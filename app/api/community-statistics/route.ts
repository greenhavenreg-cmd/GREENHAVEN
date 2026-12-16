/** Aggregate-only platform and community membership history. */
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { supabaseRpc } from "@/lib/server/supabase/rest-client"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache" }
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers })

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return reply({ ok: false, error: "AUTH_REQUIRED" }, 401)
  const rate = await checkDurableRateLimit(`membership-statistics:${auth.userId}`, 60, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return reply({ ok: false, error: durableRateLimitCode(rate), retryAfterSec: rate.retryAfterSec }, durableRateLimitStatus(rate))
  const url = new URL(request.url)
  const communityId = (url.searchParams.get("communityId") || "").trim() || null
  if (communityId && (communityId.length > 160 || /[\u0000-\u001f]/.test(communityId))) return reply({ ok: false, error: "INVALID_COMMUNITY_ID" }, 400)
  const fromRaw = url.searchParams.get("from")
  const toRaw = url.searchParams.get("to")
  const from = fromRaw ? new Date(fromRaw) : null
  const to = toRaw ? new Date(toRaw) : null
  if ((fromRaw && Number.isNaN(from!.getTime())) || (toRaw && Number.isNaN(to!.getTime())) || (from && to && from >= to)) return reply({ ok: false, error: "INVALID_DATE_RANGE" }, 400)
  const result = await supabaseRpc<Record<string, unknown>>("gh_membership_statistics", {
    p_community_id: communityId, p_from: from?.toISOString() ?? null, p_to: to?.toISOString() ?? null,
  }, { timeoutMs: 8_000 })
  if (!result.ok || !result.data || typeof result.data !== "object") return reply({ ok: false, error: "STATISTICS_UNAVAILABLE" }, 503)
  const data = result.data
  if (data.ok !== true) return reply({ ok: false, error: data.error === "NOT_FOUND" ? "COMMUNITY_NOT_FOUND" : "STATISTICS_UNAVAILABLE" }, data.error === "NOT_FOUND" ? 404 : 503)
  return reply(data)
}
