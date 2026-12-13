# RUN516 — Payout requests no longer lock after a failure that never reached Pi (2026-11-28)

## Problem
`/api/economy/earnings/withdrawals/execute` marked the request `uncertain` on ANY failure, including failures that happen before Pi is asked to create a payment (SDK initialisation, the read-only incomplete-payment lookup, or another payment holding the shared A2U lane). An `uncertain` request cannot be retried or self-released, so every misconfiguration during setup left a locked withdrawal that needed manual SQL.

## Change
* New migration `20261128120001_run516_pi_earnings_end_execution_unstarted.sql` (**operator-applied**): `gh_pi_earnings_payout_end_execution_unstarted` returns a request to `reserved` only when the caller owns both leases, no provider payment/txid/receipt exists and it was the first attempt. Otherwise it behaves like the old `uncertain` path. It never releases or credits the reservation.
* The execute route tracks `providerUntouched` (cleared immediately before `createPayment`). A failure while it is still true returns `PI_EARNINGS_PROVIDER_NOT_REACHED` with the diagnostic code and stage; failures at or after create stay `uncertain` exactly as before.
* The withdraw sheet explains the new outcome and shows the reference code.

## Not changed
Ambiguous prior attempts stay locked for operator reconciliation; no payment is created without exact binding; settlement still requires the independent receipt read.

## Operator
Apply the migration in Supabase. Until it is applied the route falls back to the old `uncertain` handling (safe, but not self-recovering).
