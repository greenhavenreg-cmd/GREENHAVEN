/** POST /api/social/restricts — { targetUserId, restrict: boolean } */
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { socialDbConfigured, socialRpc } from "@/lib/server/social/rpc"
import { nonDurableWriteResponse } from "@/lib/server/production-guard"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { humanizeRelationshipError, sanitizeTargetUserId } from "@/lib/server/social/relationship-integrity"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"


export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: { "Cache-Control": "no-store, private" } })
  const rate = await checkDurableRateLimit(`social-read:${auth.userId}:restricts`, 120, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate), retryAfterSec: rate.retryAfterSec }, { status: durableRateLimitStatus(rate), headers: { "Cache-Control": "no-store, private", "Retry-After": String(rate.retryAfterSec) } })
  if (!socialDbConfigured()) return NextResponse.json({ ok: false, durable: false, error: "SOCIAL_STORE_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store, private" } })
  const result = await socialRpc("gh_social_restrict_list", { p_user_id: auth.userId })
  const payload = result.data as { ok?: boolean; restrictedIds?: unknown; error?: string } | null
  if (!result.ok || !payload || payload.ok === false || !Array.isArray(payload.restrictedIds)) return NextResponse.json({ ok: false, durable: false, error: "RESTRICT_LIST_FAILED", requiresMigration: "20261207120000_run642_social_privacy_list_rpcs.sql" }, { status: 503, headers: { "Cache-Control": "no-store, private" } })
  const restrictedIds = [...new Set(payload.restrictedIds.filter((value): value is string => typeof value === "string").map((id) => id.trim()).filter((id) => id.length > 0 && id.length <= 160 && !/[\u0000-\u001f\u007f]/.test(id)))].slice(0, 1000)
  return NextResponse.json({ ok: true, durable: true, restrictedIds }, { headers: { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" } })
}

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) {
    return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401 })
  }
  const rate = await checkDurableRateLimit(`social-write:${auth.userId}:restrict`, 60, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate), retryAfterSec: rate.retryAfterSec }, { status: durableRateLimitStatus(rate), headers: { "Cache-Control": "no-store", "Retry-After": String(rate.retryAfterSec) } })
  const parsedBody = await readBoundedJson(request, 4096)
  if (!parsedBody.ok) return NextResponse.json({ ok: false, error: parsedBody.error }, { status: parsedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers: { "Cache-Control": "no-store" } })
  const body = parsedBody.value
  const targetCheck = sanitizeTargetUserId(body.targetUserId, auth.userId)
  if (!targetCheck.ok) return NextResponse.json({ ok: false, error: targetCheck.error, message: humanizeRelationshipError(targetCheck.error) }, { status: 400, headers: { "Cache-Control": "no-store, private" } })
  const targetUserId = targetCheck.targetUserId
  const restrict = body.restrict !== false && body.restrict !== "false"
  if (!socialDbConfigured()) {
    const nd = nonDurableWriteResponse("Restrict", { extra: { restricted: restrict } })
    return NextResponse.json(nd.body, { status: nd.status })
  }
  const result = await socialRpc("gh_restrict_set", {
    p_restrictor: auth.userId,
    p_restricted: targetUserId,
    p_restrict: restrict,
  })
  const data = result.data as { ok?: boolean; error?: string }
  if (!result.ok || data?.ok === false) {
    return NextResponse.json(
      { ok: false, error: data?.error || result.error || "RESTRICT_FAILED" },
      { status: 503 }
    )
  }
  return NextResponse.json({ ok: true, durable: true, restricted: Boolean((data as { restricted?: boolean }).restricted ?? restrict) }, { headers: { "Cache-Control": "no-store, private" } })
}
