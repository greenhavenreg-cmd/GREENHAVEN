# RUN524 — Success moments: "The Haven Seal" (2026-11-29)

## Problem
Confirmed payments, completed withdrawals, new accounts and sign-ins ended in a small toast or a line of text. After a withdrawal the only evidence was an easily missed toast, so users could not tell it had worked.

## Change
One shared, dependency-free success moment.
* `lib/success-moment.ts`: the `ghc:celebrate` event contract, `celebrate()` emitter and a strict normalizer (kind allow-list, control characters stripped, length bounds, number validation).
* `components/ghc/success-moment.tsx`: a single host mounted once in the authenticated shell (`components/app-wrapper.tsx`). Queues up to three moments, collapses duplicate keys for 8 s, uses `useDialogA11y` for the deliberate moments.
* `app/gh-success-moment.css`: deep-forest veil, gold seal whose ring draws itself, grown laurel, one inscribed mark (check for money, heart for people), one expanding ring of light, drifting gold embers, serif headline, tabular count-up for amounts. CSS only; no new dependency, no randomness.
* Haptic (short vibrate) and a quiet three-note chime for deliberate moments. The chime is muted by setting `localStorage["gh:celebrate-sound"] = "off"`. Reduced-motion users get the same words instantly with no animation, haptic or sound.

## Where it fires (only after the outcome is confirmed)
| Moment | Trigger |
| --- | --- |
| Withdrawal | `/withdrawals/process` returned `status: "paid"` (Pi confirmed the payout); shows the net π sent and a short reference |
| Membership | authoritative membership status read agrees with the purchased tier (Pi and GHC paths) |
| Marketplace listing fee | server confirmed the listing and a fee payment id exists |
| Community creation fee | server confirmed fee settlement and creation |
| GH Pay purchase | Pi payment fulfilled by the server (membership only when activation was confirmed; same key as the membership screen so it is shown once) |
| Registration | `completeOnboarding()` resolved true (server confirmed) |
| Sign-in | server-verified returning account, once per browser session, brief and self-dismissing; new accounts get the registration moment instead |

Pending, uncertain, released or failed outcomes never celebrate; their existing explicit messages are unchanged.

## Not changed
No server, SQL, ledger, fee, withdrawal or entitlement logic. Existing toasts and the membership success sheet remain (the sheet appears after the moment is dismissed).

## Verification
`node scripts/check-run524-success-moments.mjs` and `scripts/test-run524-success-moment.mjs` (static + normalizer behaviour). Not yet done: typecheck, lint, build, and a look on a real device, including the Pi Browser.
