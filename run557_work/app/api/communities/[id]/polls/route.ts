/** Durable Community poll listing, creation and single-choice voting. */
import { securePrefixedId } from "@/lib/secure-id"
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { getServerProfile } from "@/lib/server/identity/profile-store"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { sanitizeCommunityId } from "@/lib/server/community/community-integrity"
import { socialDbConfigured, socialRpc } from "@/lib/server/social/rpc"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const NO_STORE = { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" }
type Ctx = { params: Promise<{ id: string }> }

async function resolveCommunityId(ctx: Ctx) {
  const { id } = await ctx.params
  const communityId = sanitizeCommunityId(id)
  return communityId && /^[a-zA-Z0-9_-]{1,160}$/.test(communityId) ? communityId : null
}

export async function GET(request: Request, ctx: Ctx) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: NO_STORE })
  const rate = await checkDurableRateLimit(`community-polls-read:${auth.userId}`, 60, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate), retryAfterSec: rate.retryAfterSec }, { status: durableRateLimitStatus(rate), headers: { ...NO_STORE, "Retry-After": String(rate.retryAfterSec) } })
  const communityId = await resolveCommunityId(ctx)
  if (!communityId) return NextResponse.json({ ok: false, error: "INVALID_ID" }, { status: 400, headers: NO_STORE })
  if (!socialDbConfigured()) return NextResponse.json({ ok: false, error: "STORE_UNAVAILABLE", durable: false }, { status: 503, headers: NO_STORE })
  const result = await socialRpc("gh_community_poll_list", { p_community_id: communityId, p_viewer_id: auth.userId, p_limit: 30 })
  const data = result.data as { ok?: boolean; error?: string; polls?: unknown[] } | null
  if (!result.ok || data?.ok === false || !Array.isArray(data?.polls)) {
    const code = data?.error || result.error || "POLLS_UNAVAILABLE"
    return NextResponse.json({ ok: false, durable: false, error: code }, { status: code === "FORBIDDEN" ? 403 : 503, headers: NO_STORE })
  }
  return NextResponse.json({ ok: true, durable: true, polls: data.polls }, { headers: NO_STORE })
}

export async function POST(request: Request, ctx: Ctx) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: NO_STORE })
  const limited = await enforceUserMutationRateLimit(auth.userId, "communities/[id]/polls:POST", 12, 60_000, { failClosed: true })
  if (limited) return limited
  const communityId = await resolveCommunityId(ctx)
  if (!communityId) return NextResponse.json({ ok: false, error: "INVALID_ID" }, { status: 400, headers: NO_STORE })
  if (!socialDbConfigured()) return NextResponse.json({ ok: false, error: "STORE_UNAVAILABLE", durable: false }, { status: 503, headers: NO_STORE })
  const parsed = await readBoundedJson(request, 12 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers: NO_STORE })
  const body = parsed.value
  if (body.action != null && typeof body.action !== "string") return NextResponse.json({ ok: false, error: "INVALID_ACTION" }, { status: 400, headers: NO_STORE })
  const action = typeof body.action === "string" ? body.action.trim() : "create"

  if (action === "vote") {
    const pollId = typeof body.pollId === "string" ? body.pollId.trim() : ""
    const optionId = typeof body.optionId === "string" ? body.optionId.trim() : ""
    if (!/^[a-zA-Z0-9_-]{1,180}$/.test(pollId) || !/^[a-zA-Z0-9_-]{1,40}$/.test(optionId)) {
      return NextResponse.json({ ok: false, error: "INVALID_VOTE" }, { status: 400, headers: NO_STORE })
    }
    const result = await socialRpc("gh_community_poll_vote", { p_community_id: communityId, p_poll_id: pollId, p_user_id: auth.userId, p_option_id: optionId })
    const data = result.data as { ok?: boolean; error?: string } | null
    if (!result.ok || data?.ok === false) {
      const code = data?.error || result.error || "VOTE_FAILED"
      const status = code === "FORBIDDEN" ? 403 : code === "NOT_FOUND" ? 404 : code === "ALREADY_VOTED" || code === "POLL_CLOSED" ? 409 : 400
      return NextResponse.json({ ok: false, error: code }, { status, headers: NO_STORE })
    }
    return NextResponse.json({ ok: true, durable: true }, { headers: NO_STORE })
  }

  if (action !== "create") return NextResponse.json({ ok: false, error: "INVALID_ACTION" }, { status: 400, headers: NO_STORE })
  const question = typeof body.question === "string" ? body.question.normalize("NFKC").trim() : ""
  const rawOptions = Array.isArray(body.options) ? body.options : []
  const options = rawOptions.slice(0, 8).map((value: unknown, index: number) => ({ id: `opt_${index + 1}`, text: typeof value === "string" ? value.normalize("NFKC").trim() : "" }))
  const uniqueTexts = new Set(options.map((option: { text: string }) => option.text.toLocaleLowerCase()))
  const closesAtRaw = body.closesAt
  const closesAt = typeof closesAtRaw === "number" && Number.isSafeInteger(closesAtRaw) ? new Date(closesAtRaw) : null
  if (!question || question.length > 500 || /[\u0000-\u001f\u007f]/.test(question) || rawOptions.length < 2 || rawOptions.length > 8 || options.some((option: { text: string }) => !option.text || option.text.length > 120 || /[\u0000-\u001f\u007f]/.test(option.text)) || uniqueTexts.size !== options.length || !closesAt || !Number.isFinite(closesAt.getTime()) || closesAt.getTime() < Date.now() + 60 * 60 * 1000 || closesAt.getTime() > Date.now() + 30 * 24 * 60 * 60 * 1000) {
    return NextResponse.json({ ok: false, error: "INVALID_POLL" }, { status: 400, headers: NO_STORE })
  }

  const profile = await getServerProfile(auth.userId).catch(() => null)
  const authorName = String(profile?.displayName || profile?.username || auth.username || "Member").slice(0, 120)
  const authorPhoto = String(profile?.photos?.[0] || "").slice(0, 2000)
  const result = await socialRpc("gh_community_poll_create", {
    p_community_id: communityId,
    p_actor_id: auth.userId,
    p_post_id: securePrefixedId("post"),
    p_poll_id: securePrefixedId("poll"),
    p_author_name: authorName,
    p_author_photo: authorPhoto,
    p_question: question,
    p_options: options,
    p_closes_at: closesAt.toISOString(),
  })
  const data = result.data as { ok?: boolean; error?: string; poll?: unknown } | null
  if (!result.ok || data?.ok === false || !data?.poll) {
    const code = data?.error || result.error || "POLL_CREATE_FAILED"
    const status = code === "NOT_A_MEMBER" ? 403 : code === "COMMUNITY_NOT_FOUND" ? 404 : ["INVALID_INPUT", "INVALID_OPTIONS", "INVALID_CLOSE_TIME"].includes(code) ? 400 : 503
    return NextResponse.json({ ok: false, durable: false, error: code }, { status, headers: NO_STORE })
  }
  return NextResponse.json({ ok: true, durable: true, poll: data.poll }, { headers: NO_STORE })
}
