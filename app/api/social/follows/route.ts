/**
 * GET  /api/social/follows
 *   - no query: session user's following + followers lists
 *   - ?targetUserId=: authoritative status + counts for that user
 * POST /api/social/follows — { targetUserId, follow: boolean }
 *   Actor is always the session user. Client follower IDs ignored.
 */
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit } from "@/lib/server/security/control-plane"
import { socialDbConfigured, socialRpc } from "@/lib/server/social/rpc"
import { getServerProfile } from "@/lib/server/identity/profile-store"
import { hasMutualMatch } from "@/lib/server/social/profile-visibility"
import { emitSocialNotification } from "@/lib/server/social/notifications"
import { nonDurableWriteResponse } from "@/lib/server/production-guard"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import {
  humanizeRelationshipError,
  sanitizeTargetUserId,
} from "@/lib/server/social/relationship-integrity"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) {
    return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401 })
  }

  const readRate = await checkDurableRateLimit(`follow-read:${auth.userId}`, 120, 60_000, { onUnavailable: "deny" })
  if (!readRate.ok) return NextResponse.json({ ok: false, error: readRate.unavailable ? "RATE_LIMIT_UNAVAILABLE" : "RATE_LIMITED", retryAfterSec: readRate.retryAfterSec }, { status: readRate.unavailable ? 503 : 429, headers: { "Cache-Control": "no-store, private", "Retry-After": String(readRate.retryAfterSec) } })

  const url = new URL(request.url)
  const targetUserId = String(url.searchParams.get("targetUserId") || "").trim()

  if (!socialDbConfigured()) {
    return NextResponse.json({ ok: false, durable: false, error: "SOCIAL_STORE_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" } })
  }

  if (targetUserId) {
    if (targetUserId.length > 160 || /[\u0000-\u001f\u007f]/.test(targetUserId)) return NextResponse.json({ ok: false, error: "INVALID_TARGET" }, { status: 400, headers: { "Cache-Control": "no-store" } })
    const result = await socialRpc("gh_follow_status", {
      p_actor_id: auth.userId,
      p_target_id: targetUserId,
    })
    const data = (result.data || {}) as Record<string, unknown>
    if (!result.ok || data.ok === false) {
      return NextResponse.json(
        { ok: false, error: String(data.error || result.error || "STATUS_FAILED") },
        { status: 503 }
      )
    }
    return NextResponse.json({
      ok: true,
      durable: true,
      targetUserId: String(data.targetUserId || targetUserId),
      isFollowing: Boolean(data.isFollowing),
      blocked: Boolean(data.blocked),
      followersCount: Number(data.followersCount) || 0,
      followingCount: Number(data.followingCount) || 0,
    })
  }

  const result = await socialRpc("gh_follow_list", { p_user_id: auth.userId })
  if (!result.ok || !result.data || (result.data as Record<string, unknown>).ok === false) {
    return NextResponse.json({ ok: false, durable: false, error: "FOLLOW_LIST_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" } })
  }
  const data = result.data as { following?: string[]; followers?: string[] }
  const normalizeIds = (rows: unknown) => Array.isArray(rows) ? [...new Set(rows.filter((id): id is string => typeof id === "string" && id.trim().length > 0 && id.trim().length <= 160 && !/[\u0000-\u001f\u007f]/.test(id)).map((id) => id.trim()))].slice(0, 5000) : []
  const following = normalizeIds(data?.following)
  const followers = normalizeIds(data?.followers)
  return NextResponse.json({
    ok: true,
    durable: true,
    following,
    followers,
    followingCount: following.length,
    followersCount: followers.length,
  })
}

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) {
    return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401 })
  }

  const rl = await checkDurableRateLimit(`follow:${auth.userId}`, 40, 60_000, { onUnavailable: "deny" })
  if (!rl.ok) return NextResponse.json({ ok: false, error: rl.unavailable ? "RATE_LIMIT_UNAVAILABLE" : "RATE_LIMITED", retryAfterSec: rl.retryAfterSec }, { status: rl.unavailable ? 503 : 429, headers: { "Cache-Control": "no-store", "Retry-After": String(rl.retryAfterSec) } })

  const parsedBody = await readBoundedJson(request, 4096)
  if (!parsedBody.ok) return NextResponse.json({ ok: false, error: parsedBody.error }, { status: parsedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers: { "Cache-Control": "no-store" } })
  const body = parsedBody.value
  // Ignore body.followerId / body.actorId entirely
  void body.followerId
  void body.actorId
  void body.userId

  const targetCheck = sanitizeTargetUserId(body.targetUserId, auth.userId)
  if (!targetCheck.ok) {
    return NextResponse.json(
      { ok: false, error: targetCheck.error, message: humanizeRelationshipError(targetCheck.error) },
      { status: 400, headers: { "Cache-Control": "no-store, private" } }
    )
  }
  const targetUserId = targetCheck.targetUserId

  const follow = body.follow !== false && body.follow !== "false"

  if (!socialDbConfigured()) {
    const nd = nonDurableWriteResponse("Follow", { extra: { following: follow, targetUserId } })
    return NextResponse.json(nd.body, { status: nd.status })
  }

  // Enforce the recipient's persisted follow privacy on the server. Unfollow is
  // always permitted so a policy change cannot trap an existing follower.
  if (follow) {
    const target = await getServerProfile(targetUserId)
    if (!target || !target.onboarded) {
      return NextResponse.json({ ok: false, error: "USER_NOT_FOUND" }, { status: 404, headers: { "Cache-Control": "no-store, private" } })
    }
    const payload = target.profilePayload && typeof target.profilePayload === "object" ? target.profilePayload : {}
    const rawPrivacy = payload.privacySettings && typeof payload.privacySettings === "object"
      ? payload.privacySettings as Record<string, unknown>
      : payload.privacy && typeof payload.privacy === "object"
        ? payload.privacy as Record<string, unknown>
        : {}
    const whoCanFollow = String(rawPrivacy.whoCanFollow ?? payload.whoCanFollow ?? "everyone").trim().toLowerCase()
    if (whoCanFollow === "no-one") {
      return NextResponse.json({ ok: false, error: "FOLLOW_RESTRICTED", message: "This member has disabled new followers." }, { status: 403, headers: { "Cache-Control": "no-store, private" } })
    }
    if (whoCanFollow === "matches-only" && !await hasMutualMatch(auth.userId, targetUserId)) {
      return NextResponse.json({ ok: false, error: "FOLLOW_RESTRICTED", message: "This member only accepts followers from mutual matches." }, { status: 403, headers: { "Cache-Control": "no-store, private" } })
    }
  }

  const result = await socialRpc("gh_follow_set", {
    p_follower_id: auth.userId,
    p_following_id: targetUserId,
    p_follow: follow,
  })
  const data = (result.data || {}) as { ok?: boolean; error?: string; following?: boolean }
  if (!result.ok || data?.ok === false) {
    const code = String(data?.error || result.error || "FOLLOW_FAILED")
    const status = code === "BLOCKED" || code === "SELF" ? 400 : 503
    return NextResponse.json(
      { ok: false, error: code, message: humanizeRelationshipError(code) },
      { status, headers: { "Cache-Control": "no-store, private" } }
    )
  }

  // Refresh compact counts for target
  let followersCount: number | undefined
  let followingCount: number | undefined
  const status = await socialRpc("gh_follow_status", {
    p_actor_id: auth.userId,
    p_target_id: targetUserId,
  })
  if (status.ok && status.data && typeof status.data === "object") {
    const s = status.data as Record<string, unknown>
    followersCount = Number(s.followersCount) || 0
    followingCount = Number(s.followingCount) || 0
  }

  let notificationRecorded: boolean | null = null
  if (follow && (data?.following ?? follow)) {
    notificationRecorded = await emitSocialNotification({
      recipientUserId: targetUserId,
      actorUserId: auth.userId,
      type: "follow",
      entityType: "user",
      entityId: auth.userId,
      title: "New follower",
      body: "Someone started following you",
      dedupeKey: `follow:${auth.userId}:${targetUserId}`,
      metadata: { actorUserId: auth.userId },
    })
  }

  return NextResponse.json({
    ok: true,
    durable: true,
    targetUserId,
    following: data?.following ?? follow,
    notificationRecorded,
    followersCount,
    followingCount,
  })
}
