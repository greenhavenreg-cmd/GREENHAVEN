# RUN519 — A Pi rejection at create no longer locks the withdrawal (2026-11-29)

## Problem
The execute route cleared `providerUntouched` just before `sdk.createPayment`, so ANY failure at that stage — including a definite 4xx rejection from Pi such as a user-not-found error — left the request `uncertain`. An `uncertain` request cannot be retried or self-released (request `507217cc…` shows this). The earlier RUN516 recovery only covered failures before create.

## Change
* `piA2uCreateDefinitelyRejected(error)` (`lib/server/payments/pi-platform-a2u.ts`): true only for an HTTP 400/401/403/404/422 from Pi with no payment object attached.
* The execute route treats such a rejection at `CREATE_PAYMENT` like a pre-provider failure: it returns `PI_EARNINGS_PROVIDER_NOT_REACHED` and ends the execution through the existing RUN516 function, which returns the request to `reserved` only on a first attempt with no provider evidence. 5xx, timeouts, network errors and any response carrying a payment stay `uncertain`.
* The withdraw sheet explains a `USER_NOT_FOUND` reference in plain words.
No SQL change, no ledger/fee/reservation change, nothing is released by this change.

## Not fixed (needs Testnet evidence)
This change makes the failure retryable and visible; it does not make Pi accept the recipient. The reference code shown in the sheet (or the Vercel log line `provider execution did not reach verified settlement`, with `stage` and `diagnosticCode`) names the actual cause. `PI_CREATE_PAYMENT_USER_NOT_FOUND` means Pi does not know the stored `recipient_pi_app_uid` for this app's Testnet API key; the user must sign in again from the Pi Browser and grant the payments and wallet scopes.

## Operator (read-only diagnostics)
```sql
select id,status,failure_code,execution_attempts,provider_payment_id,recipient_pi_app_uid,updated_at
from public.gh_pi_earnings_payout_requests order by updated_at desc limit 10;
select * from public.gh_pi_a2u_sequence_lease;
select * from public.gh_pi_a2u_review_queue order by 1 desc limit 10;
```
A request in `reserved` can be returned to the balance by the user with "Check for releasable requests" (`/api/economy/earnings/withdrawals/cancel`). Request `507217cc…` is `uncertain` and needs operator reconciliation: confirm in Pi that no payment exists for it before releasing.
