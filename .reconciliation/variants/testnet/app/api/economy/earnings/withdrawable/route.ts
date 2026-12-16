/**
 * Phase 6 — Authoritative withdrawable PI earnings balance.
 * GET only. Never accepts client-supplied balances or amounts to mutate.
 */
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { getWithdrawableBalance } from "@/lib/server/earnings/unified-ledger"
import { getWalletAuthorization } from "@/lib/server/identity/wallet-authorization"
import { isMainnetDeployment } from "@/lib/server/economy/pi-only-commerce"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache" }

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) {
    return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: noStore })
  }
  // Mainnet outgoing-wallet approval is not recorded. Do not probe the earnings
  // ledger or wallet-authorization RPCs from this read endpoint.
  if (isMainnetDeployment()) {
    return NextResponse.json({
      ok: true, enabled: false, status: "disabled", currency: "PI",
      available: 0, reserved: 0, pending: 0, paid: 0, withdrawable: 0,
      availableAtomic: 0, reservedAtomic: 0, pendingAtomic: 0, paidAtomic: 0, withdrawableAtomic: 0,
      eligible: false, piWalletLinked: false, reasons: ["MAINNET_OUTGOING_WALLET_NOT_APPROVED"],
      reason: "MAINNET_OUTGOING_WALLET_NOT_APPROVED",
      walletAuthorization: { active: false, authorizationActive: false, uidMatchesAuthorization: false, available: false, error: null },
      message: "Pi earnings withdrawals are unavailable until the Mainnet app outgoing wallet is approved. No earnings or wallet-authorization RPC was called.",
    }, { headers: noStore })
  }
  const limit = await checkDurableRateLimit(`earnings-withdrawable:${auth.userId}`, 60, 60_000, { onUnavailable: "deny" })
  if (!limit.ok) {
    return NextResponse.json({ ok: false, error: durableRateLimitCode(limit) }, { status: durableRateLimitStatus(limit), headers: noStore })
  }
  const snapshot = await getWithdrawableBalance(auth.userId)
  if (!snapshot.ok) {
    const status = snapshot.error === "EARNINGS_LEDGER_UNAVAILABLE" ? 503 : 409
    return NextResponse.json({ ok: false, error: snapshot.error }, { status, headers: noStore })
  }
  const walletAuth = await getWalletAuthorization(auth.userId)
  return NextResponse.json(
    {
      ...snapshot,
      walletAuthorization: {
        active: walletAuth.authorizationActive === true && walletAuth.uidMatchesAuthorization === true,
        authorizationActive: walletAuth.authorizationActive === true && walletAuth.uidMatchesAuthorization === true,
        uidMatchesAuthorization: walletAuth.uidMatchesAuthorization === true,
        available: walletAuth.ok === true && walletAuth.error !== "WALLET_AUTHORIZATION_UNAVAILABLE",
        error: walletAuth.error || null,
        authorizedPiAppUid: walletAuth.authorizedPiAppUid || null,
        mappedPiAppUid: walletAuth.mappedPiAppUid || null,
        piWalletAddress: walletAuth.piWalletAddress || null,
        walletAddressSource: walletAuth.walletAddressSource || null,
        walletAddressVerifiedAt: walletAuth.walletAddressVerifiedAt || null,
        walletScopeVerifiedAt: walletAuth.walletScopeVerifiedAt || null,
        walletAddressPending: walletAuth.walletAddressPending === true,
        consentedAt: walletAuth.consentedAt || null,
      },
      policy: {
        rounding: "floor_atomic",
        withdrawalFeeBps: 300,
        withdrawalFeeNote: "3% of gross; net sent to Pi wallet linked at authentication",
        concurrentReserves: "pg_advisory_xact_lock per user",
        authority: "gh_earnings_ledger_entries",
      },
      ok: true,
    },
    { headers: noStore },
  )
}
