# RUN524 — Success moments: "The Haven Seal" (2026-11-29)

## Problem
Confirmed payments, completed withdrawals, new accounts and sign-ins ended in a small toast or a line of text. After a withdrawal the only evidence was an easily missed toast, so users could not tell it had worked.

## Change
One shared, dependency-free success moment.
* `lib/success-moment.ts`: the `ghc:celebrate` event contract, `celebrate()` emitter and a strict normalizer (kind allow-list, control characters stripped, length bounds, number validation).
* `components/ghc/success-moment.tsx`: a single host mounted once in the authenticated shell (`components/app-wrapper.tsx`). Queues up to three moments, collapses duplicate keys for 8 s, uses `useDialogA11y` for the deliberate moments.
* `app/gh-success-moment.css`: deep-forest veil, gold seal whose ring draws itself, grown laurel, one inscribed mark (check for money, heart for people), one expanding ring of light, drifting gold embers, serif headline, tabular count-up for amounts. CSS only; no new dependency, no randomness.
* Haptic (short vibrate) and a quiet three-note chime for deliberate moments. The chime is muted by setting `localStorage["gh:celebrate-sound"] = "off"`. Reduced-motion users get the same words instantly with no animation, haptic or sound.

## Brand identity (official assets only)
* Money moments (payment, withdrawal, membership, funds received) carry the **GreenHaven Coin**: the official `ghc-coin-logo.png` is "minted" at the centre of the seal (a single 3D turn, one gold shine, then a gold confirmation badge). GHC amounts show the coin glyph beside the number; Pi amounts keep the π sign. The funds-received banner shows the coin for GHC.
* Every other moment (registration, sign-in) carries the **official GreenHaven logo mark** (`greenhaven-mark-dark.png`) at the centre of the seal.
* All moments are signed with the official dark lockup (`greenhaven-lockup-dark.png`). No logo is redrawn or recoloured; assets come from `brandAssets` (lib/design-system.ts) and are warmed once so they never pop in.
* Known limit: `ghc-coin-logo.png` is only 128 x 128 px, so on high-density phones the coin is upscaled and looks slightly soft. Supplying a 512 x 512 transparent PNG under the same filename sharpens it with no code change.

## Timing standard
* Enter 400 ms, exit 200 ms (exits shorter than entrances), Material-3 style emphasized easing; the seal draws over 1.2 s with ~120 ms staggers, so it builds rather than flashes.
* Nothing loops and nothing animates longer than 5 s (WCAG 2.2.2); nothing strobes (WCAG 2.3.1). The only "light" is one slow sweep or one expanding ring.
* Money moments never auto-dismiss. Auto-dismissed surfaces stay for 1.5 s + 0.3 s per word, between 4 s and 9 s (the incoming-funds banner at least 6 s) and pause while hovered, focused or touched.
* Reduced motion shows the final state instantly with no haptic or sound.

## Funds received (any screen)
`components/ghc/incoming-funds-watcher.tsx` polls the existing authenticated `GET /api/economy/notifications?unreadOnly=1` every 20 s while the tab is visible and the session is server-verified (and on focus/online). `lib/incoming-funds.ts` (pure, unit tested) turns server-recorded `*_RECEIVED` notifications (today: `GHC_RECEIVED` from transfers) into a non-blocking top banner: `+ GHC 250.00 · From Ada`, one slow light sweep, tap to open the wallet, dismiss button, never steals focus and never covers a PIN or payment dialog.
* First run per account in a browser seeds existing items and shows nothing (no history replay); only items under 2 h old are shown; each id once; several arrivals in one poll collapse to one banner per currency.
* Notifications are not marked read here; the bell remains the record.
* Pi: the server records no "Pi received" notification today (Pi leaves the app only through withdrawals, which get the full-screen moment with the amount sent). The planner already accepts `PI_*_RECEIVED` events with `currency: "PI"` once a server path records one.

## Where it fires (only after the outcome is confirmed)
| Moment | Trigger |
| --- | --- |
| Withdrawal | `/withdrawals/process` returned `status: "paid"` (Pi confirmed the payout); shows the net π sent and a short reference |
| Membership | authoritative membership status read agrees with the purchased tier (Pi and GHC paths) |
| Marketplace listing fee | server confirmed the listing and a fee payment id exists |
| Community creation fee | server confirmed fee settlement and creation |
| GH Pay purchase | Pi payment fulfilled by the server (membership only when activation was confirmed; same key as the membership screen so it is shown once) |
| Incoming GHC | server-recorded `GHC_RECEIVED` notification, fresh and unseen (banner, not full-screen) |
| Registration | `completeOnboarding()` resolved true (server confirmed) |
| Sign-in | server-verified returning account, once per browser session, brief and self-dismissing; new accounts get the registration moment instead |

Pending, uncertain, released or failed outcomes never celebrate; their existing explicit messages are unchanged.

## Not changed
No server, SQL, ledger, fee, withdrawal or entitlement logic. Existing toasts and the membership success sheet remain (the sheet appears after the moment is dismissed).

## Verification
`node scripts/check-run524-success-moments.mjs` plus `scripts/test-run524-success-moment.mjs` and `scripts/test-run524-incoming-funds.mjs`. Not yet done: typecheck, lint, build, and a look on a real device, including the Pi Browser.
