/**
 * RUN646 — authenticated economic overview.
 * Composes independently authoritative subsystems without merging asset balances.
 * A failed source is reported as unavailable; it is never replaced with a fabricated zero.
 */
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { getReferralStatus } from "@/lib/server/referral/referral-service"
import { getRegistrationBonusStatus } from "@/lib/server/earnings/registration-bonus"
import { getEarningsStatement, getWithdrawableBalance } from "@/lib/server/earnings/unified-ledger"
import { commissionPolicyPublic } from "@/lib/server/marketplace/commission"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "private, no-store, no-cache, max-age=0, must-revalidate", Pragma: "no-cache" }

type Source<T> = { status: "available"; data: T } | { status: "unavailable"; error: string }
function source<T>(result: PromiseSettledResult<T>, isOk: (value: T) => boolean): Source<T> {
  if (result.status === "fulfilled" && isOk(result.value)) return { status: "available", data: result.value }
  const value = result.status === "fulfilled" ? result.value as { error?: unknown } : null
  return { status: "unavailable", error: String(value?.error || (result.status === "rejected" ? "SOURCE_UNAVAILABLE" : "SOURCE_REJECTED")).slice(0, 80) }
}

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: noStore })
  const limit = await checkDurableRateLimit(`economy-overview:${auth.userId}`, 30, 60_000, { onUnavailable: "deny" })
  if (!limit.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(limit), retryAfterSec: limit.retryAfterSec }, { status: durableRateLimitStatus(limit), headers: noStore })

  const rowLimit = Math.min(50, Math.max(1, Number(new URL(request.url).searchParams.get("limit") || 25) || 25))
  const results = await Promise.allSettled([
    getReferralStatus(auth.userId),
    getRegistrationBonusStatus(auth.userId),
    getEarningsStatement(auth.userId, rowLimit),
    getWithdrawableBalance(auth.userId),
  ] as const)
  const [referral, registrationBonus, earnings, payout] = results
  const payload = {
    ok: true,
    durable: true,
    generatedAt: new Date().toISOString(),
    assets: { ghc: "GHC", pi: "PI", balancesAreSeparate: true },
    sources: {
      referral: source(referral, (v) => v.ok === true),
      registrationBonus: source(registrationBonus, (v) => v.ok === true),
      piEarnings: source(earnings, (v) => v.ok === true),
      piPayoutReadiness: source(payout, (v) => v.ok === true),
    },
    marketplace: {
      commission: commissionPolicyPublic(),
      listingFee: "Quote through /api/marketplace/listing-fee; fee rates remain subject to explicit approval/configuration.",
    },
    authority: "Each source retains its own database ledger and settlement authority; this response is a read-only composition.",
  }
  const unavailable = Object.values(payload.sources).filter((item) => item.status === "unavailable").length
  return NextResponse.json({ ...payload, completeness: unavailable === 0 ? "complete" : unavailable === 4 ? "unavailable" : "partial", unavailableSources: unavailable }, { headers: noStore })
}
