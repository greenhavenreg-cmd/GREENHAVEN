/**
 * POST /api/social/blocks — { targetUserId, block: boolean }
 * Actor always from session.
 */
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { socialDbConfigured, socialRpc } from "@/lib/server/social/rpc"
import { nonDurableWriteResponse } from "@/lib/server/production-guard"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { humanizeRelationshipError, sanitizeTargetUserId } from "@/lib/server/social/relationship-integrity"
import { checkDurableRateLimit, appendSecurityEvent, requestCorrelationId, durableRateLimitStatus, durableRateLimitCode } from "@/lib/server/security/control-plane"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"


export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: { "Cache-Control": "no-store, private" } })
  const rate = await checkDurableRateLimit(`social-read:${auth.userId}:blocks`, 120, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate), retryAfterSec: rate.retryAfterSec }, { status: durableRateLimitStatus(rate), headers: { "Cache-Control": "no-store, private", "Retry-After": String(rate.retryAfterSec) } })
  if (!socialDbConfigured()) return NextResponse.json({ ok: false, durable: false, error: "SOCIAL_STORE_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store, private" } })
  const result = await socialRpc("gh_social_block_list", { p_user_id: auth.userId })
  const payload = result.data as { ok?: boolean; blockedIds?: unknown; error?: string } | null
  if (!result.ok || !payload || payload.ok === false || !Array.isArray(payload.blockedIds)) return NextResponse.json({ ok: false, durable: false, error: "BLOCK_LIST_FAILED", requiresMigration: "20261207120000_run642_social_privacy_list_rpcs.sql" }, { status: 503, headers: { "Cache-Control": "no-store, private" } })
  const blockedIds = [...new Set(payload.blockedIds.filter((value): value is string => typeof value === "string").map((id) => id.trim()).filter((id) => id.length > 0 && id.length <= 160 && !/[\u0000-\u001f\u007f]/.test(id)))].slice(0, 1000)
  return NextResponse.json({ ok: true, durable: true, blockedIds }, { headers: { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" } })
}

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) {
    return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401 })
  }
  const rate = await checkDurableRateLimit(`social-write:${auth.userId}:block`, 60, 60_000, { onUnavailable: "deny" })
  const correlationId = requestCorrelationId(request)
  if (!rate.ok) {
    void appendSecurityEvent({ eventType: "social.block.rate_limited", outcome: "blocked", reasonCode: durableRateLimitCode(rate), actorUserId: auth.userId, correlationId })
    return NextResponse.json({ ok: false, error: durableRateLimitCode(rate), retryAfterSec: rate.retryAfterSec }, { status: durableRateLimitStatus(rate) })
  }
  const parsedBody = await readBoundedJson(request, 4096)
  if (!parsedBody.ok) return NextResponse.json({ ok: false, error: parsedBody.error }, { status: parsedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers: { "Cache-Control": "no-store" } })
  const body = parsedBody.value
  // Keep block targets under the same validation contract as follow/connect actions.
  // The authenticated session remains the only source of the actor identity.
  const rawTargetUserId = typeof body.targetUserId === "string" ? body.targetUserId : body.userId
  const targetCheck = sanitizeTargetUserId(rawTargetUserId, auth.userId)
  if (!targetCheck.ok) {
    return NextResponse.json(
      { ok: false, error: targetCheck.error, message: humanizeRelationshipError(targetCheck.error) },
      { status: 400, headers: { "Cache-Control": "no-store, private" } },
    )
  }
  const targetUserId = targetCheck.targetUserId
  const block = body.block !== false && body.block !== "false"

  if (!socialDbConfigured()) {
    const nd = nonDurableWriteResponse("Block", { extra: { blocked: block } })
    return NextResponse.json(nd.body, { status: nd.status })
  }

  const result = await socialRpc("gh_block_set", {
    p_blocker_id: auth.userId,
    p_blocked_id: targetUserId,
    p_block: block,
  })
  const data = result.data as { ok?: boolean; error?: string; blocked?: boolean }
  if (!result.ok || data?.ok === false) {
    return NextResponse.json(
      { ok: false, error: data?.error || result.error || "BLOCK_FAILED" },
      { status: 503 }
    )
  }
  void appendSecurityEvent({ eventType: "social.block", outcome: "allowed", actorUserId: auth.userId, targetUserId, correlationId, metadata: { blocked: data?.blocked ?? block } })
  return NextResponse.json({
    ok: true,
    durable: true,
    blocked: data?.blocked ?? block,
  })
}
