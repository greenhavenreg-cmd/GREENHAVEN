# RUN570 — Pi payout ambiguous-recovery safety repair (2026-12-03)

## Finding

The RUN520 stale resolver treated a missing `provider_payment_id` as proof that Pi had never created a payment. That assumption is false in the current execution sequence: `sdk.createPayment(...)` returns a provider payment ID first, and only then does the worker call `gh_pi_earnings_payout_bind_provider_payment`. If Pi creates the payment but the database bind fails or its response is lost, the request can become `uncertain` with no provider ID while a real Pi payment exists. Releasing the reservation in that state risks making the same reserved funds spendable while a Pi payment may still complete.

## Changes

- Corrected `20261129120001_run520_payout_failure_auto_refund.sql`: stale auto-release is limited to Testnet requests still `reserved` with zero execution attempts, no provider ID/txid/receipt/verification, no execution start, no execution lease, and no active shared A2U lane.
- Stale `processing`/`uncertain` requests (and any reserved request with a prior execution attempt) lacking a provider ID are returned in `needsOperatorReview`. They are never released by the SQL resolver.
- Maintenance cron queues these ambiguous cases with `STALE_PAYOUT_WITHOUT_PROVIDER_ID_REQUIRES_REVIEW`; provider-ID cases retain authoritative Pi lookup and cancellation/transaction checks.
- Execute worker retries the same provider-ID bind once if the REST call throws, relying on the existing same-ID idempotent bind contract. It never retries with a different provider ID.
- The user-triggered stale resolver remains scoped to the authenticated user's own requests and inherits the corrected SQL eligibility rules.
- Service-role-only execution, RLS/ACL boundaries, append-only shared ledger release, Pi Testnet gate, and provider receipt verification remain intact.

## Verification

- RUN520/RUN570 focused payout-safety source contract: 15/15 passed.
- RUN568 Web Crypto boundary: 7/7; RUN569 Deno/Next.js boundary: 6/6.
- Documentation hygiene, dependency-lock integrity, project truth (11/11), migration inventory and Phase 24 final release review passed.
- Prebuild dry-run discovered 540 checks; dry-run only. The full `npm run verify:static` chain was attempted but did not finish within the execution window; after correcting its README no-go assertion, the final release review passed. Do not treat this as a full static-suite pass.
- Full supported Node 24.15.0 Next.js build/typecheck/lint and live Testnet payout acceptance remain separate release gates.

## Deployment and safety boundary

- RUN520 was deliberately withheld from the connected Testnet before this repair. The corrected migration has not been applied to Supabase in this run.
- No payout request, balance, reservation, Pi payment, secret, scheduler, GitHub branch, or Vercel deployment was changed.
- RUN547 remains the accepted source of truth; RUN570 is a review candidate only. Production remains **NOT APPROVED**.
