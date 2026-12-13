import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { socialDbConfigured, socialRpc } from "@/lib/server/social/rpc"
import { nonDurableReadResponse, nonDurableWriteResponse } from "@/lib/server/production-guard"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { sanitizeCommunityId } from "@/lib/server/community/community-integrity"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const NO_STORE = { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" }

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: NO_STORE })
  const rate = await checkDurableRateLimit(`community-join-requests:${auth.userId}`, 60, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate), retryAfterSec: rate.retryAfterSec }, { status: durableRateLimitStatus(rate), headers: { ...NO_STORE, "Retry-After": String(rate.retryAfterSec) } })
  if (!socialDbConfigured()) {
    const unavailable = nonDurableReadResponse("Community outgoing requests", { requests: [] })
    return NextResponse.json(unavailable.body, { status: unavailable.status, headers: NO_STORE })
  }
  const result = await socialRpc("gh_community_join_requests_list", { p_user_id: auth.userId, p_limit: 100 })
  const data = result.data as { ok?: boolean; error?: string; requests?: unknown[] } | null
  if (!result.ok || data?.ok === false) return NextResponse.json({ ok: false, durable: false, error: data?.error || result.error || "REQUESTS_UNAVAILABLE" }, { status: 503, headers: NO_STORE })
  return NextResponse.json({ ok: true, durable: true, requests: Array.isArray(data?.requests) ? data.requests : [] }, { headers: NO_STORE })
}

export async function DELETE(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: NO_STORE })
  const limited = await enforceUserMutationRateLimit(auth.userId, "communities/requests:DELETE", 20, 60_000, { failClosed: true })
  if (limited) return limited
  const parsed = await readBoundedJson(request, 4096)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers: NO_STORE })
  const communityId = sanitizeCommunityId(String(parsed.value.communityId || ""))
  if (!communityId) return NextResponse.json({ ok: false, error: "INVALID_COMMUNITY_ID" }, { status: 400, headers: NO_STORE })
  if (!socialDbConfigured()) {
    const unavailable = nonDurableWriteResponse("Community request cancellation")
    return NextResponse.json(unavailable.body, { status: unavailable.status, headers: NO_STORE })
  }
  const result = await socialRpc("gh_community_join_request_cancel", { p_community_id: communityId, p_user_id: auth.userId })
  const data = result.data as { ok?: boolean; error?: string; status?: string } | null
  if (!result.ok || data?.ok === false) {
    const code = data?.error || result.error || "CANCEL_FAILED"
    return NextResponse.json({ ok: false, error: code }, { status: code === "NO_PENDING_REQUEST" ? 409 : 503, headers: NO_STORE })
  }
  return NextResponse.json({ ok: true, durable: true, status: data?.status }, { headers: NO_STORE })
}
