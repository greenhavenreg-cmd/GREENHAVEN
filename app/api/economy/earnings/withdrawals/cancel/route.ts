/** Self-service: return payout reservations that never started execution back to Available. Funds only move back to the caller. */
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitStatus, durableRateLimitCode } from "@/lib/server/security/control-plane"
import { cancelUnstartedPayoutRequests } from "@/lib/server/earnings/unified-ledger"
import { readGhcServerEnv } from "@/lib/server/economy/env"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache" }
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers })

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return reply({ ok: false, error: "AUTH_REQUIRED" }, 401)
  const rate = await checkDurableRateLimit(`pi-earnings-cancel:${auth.userId}`, 5, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return reply({ ok: false, error: durableRateLimitCode(rate), retryAfterSec: rate.retryAfterSec }, durableRateLimitStatus(rate))
  // RUN570: the resolver releases only never-started requests; any attempted request without a bound provider ID is retained for review.
  const env = readGhcServerEnv()
  if (env.supabaseUrl && env.supabaseServiceRoleKey) {
    await fetch(`${env.supabaseUrl.replace(/\/$/, "")}/rest/v1/rpc/gh_pi_earnings_payout_auto_resolve_stale`, {
      method: "POST",
      headers: { "content-type": "application/json", apikey: env.supabaseServiceRoleKey, authorization: `Bearer ${env.supabaseServiceRoleKey}` },
      body: JSON.stringify({ p_user_id: auth.userId, p_max_age_hours: 6, p_dry_run: false, p_limit: 10 }),
      signal: AbortSignal.timeout(15_000),
    }).catch(() => null)
  }
  const r = await cancelUnstartedPayoutRequests(auth.userId)
  if (!r.ok) {
    const status = r.error === "EARNINGS_LEDGER_UNAVAILABLE" || r.error === "PAYOUT_RECOVERY_MIGRATION_PENDING" ? 503 : 409
    return reply({ ok: false, error: r.error }, status)
  }
  return reply({
    ok: true,
    released: r.released,
    releasedAtomic: r.releasedAtomic,
    items: r.items || [],
    message: r.message || null,
  })
}
