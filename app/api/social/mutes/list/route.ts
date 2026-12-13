/** GET /api/social/mutes/list — hydrate durable mute list for session user */
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { socialDbConfigured, socialRest } from "@/lib/server/social/rpc"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) {
    return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401 })
  }
  const rate = await checkDurableRateLimit(`social-read:${auth.userId}:mutes`, 120, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate), retryAfterSec: rate.retryAfterSec }, { status: durableRateLimitStatus(rate), headers: { "Cache-Control": "no-store, private", "Retry-After": String(rate.retryAfterSec) } })
  if (!socialDbConfigured()) return NextResponse.json({ ok: false, durable: false, error: "SOCIAL_STORE_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store, private" } })
  try {
    const params = new URLSearchParams({ muter_id: `eq.${auth.userId}`, select: "muted_id", order: "created_at.desc", limit: "1000" })
    const result = await socialRest<Array<{ muted_id: string }>>(`gh_user_mutes?${params.toString()}`)
    if (!result.ok || !Array.isArray(result.data)) return NextResponse.json({ ok: false, durable: false, error: "MUTE_LIST_FAILED" }, { status: 503, headers: { "Cache-Control": "no-store, private" } })
    const mutedIds = [...new Set(result.data.map((r) => String(r.muted_id || "").trim()).filter((id) => id.length > 0 && id.length <= 160 && !/[\u0000-\u001f\u007f]/.test(id)))].slice(0, 1000)
    return NextResponse.json({ ok: true, durable: true, mutedIds }, { headers: { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" } })
  } catch {
    return NextResponse.json({ ok: false, durable: false, error: "MUTE_LIST_FAILED" }, { status: 503, headers: { "Cache-Control": "no-store, private" } })
  }
}
