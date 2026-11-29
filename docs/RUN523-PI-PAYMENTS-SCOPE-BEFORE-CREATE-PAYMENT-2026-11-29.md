# RUN523 — Re-authorize the "payments" scope before every Pi payment (2026-11-29)

## Problem
Membership (VIP/VVIP), marketplace listing fees and post curation all failed at Pi with `Cannot create a payment without "payments" scope`, before any payment existed.

## Cause
The Pi SDK ties payment permission to the most recent `Pi.authenticate()` in the page. The payout wallet-consent step deliberately authenticates with `wallet_address` only (Pi's minimal-permission guidance for A2U), so after it ran, `Pi.createPayment` no longer had the `payments` scope. Every U2A payment surface shares one helper, so all three failed the same way.

## Change
* `lib/pi-runtime.ts`: remembers the scopes of the last successful authenticate; new `ensurePiPaymentsScope()` re-authenticates with `username` + `payments` only when `payments` is missing (no prompt when it is already covered).
* `lib/pi-u2a-payment.ts`: `startUserToAppPayment` calls it before `Pi.createPayment`, and shows a plain "Nothing was charged… tap Allow" message if Pi still reports a scope problem.
* Wallet consent is unchanged (still `wallet_address` only). No server, SQL, price, ledger or entitlement logic changed.

## Behaviour to expect
After a withdrawal authorization, the next payment shows one Pi permission prompt, then proceeds. Users who were never authenticated with `payments` on the current page see the same single prompt.

## Not covered
Only this scope failure is evidenced. If membership, listing or curation payments show a different error after this fix, send that message.
