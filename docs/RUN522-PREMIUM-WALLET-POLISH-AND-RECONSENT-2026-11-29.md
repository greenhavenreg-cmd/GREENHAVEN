# RUN522 — Premium wallet finish and system-upgrade payout re-consent (2026-11-29)

## Re-authorize payments after a system upgrade
* Set `GH_PAYOUT_CONSENT_EPOCH` (ISO-8601, e.g. `2026-12-01T00:00:00Z`) in Vercel. Any payout authorization whose wallet-scope proof is older than that instant stops counting as active for every payout path (withdrawal request, execute, Pi cashback claim, seller A2U), with reason `PAYOUT_CONSENT_REFRESH_REQUIRED`.
* The sheet and the payout authorization card tell the user GreenHaven was upgraded and ask them to authorize once more. Re-authorizing supersedes the old record with a fresh proof, so the requirement clears per user. Balances and history are untouched; nothing is reserved or sent without confirmation.
* Unset or blank = no forced re-consent. An invalid value is ignored and logged. No SQL, no migration.
* A withdrawal already reserved before the epoch is bumped stays reserved if execute is refused; the user re-authorizes, and the existing release/retry controls apply.

## Premium finish (visual only)
* New `app/gh-wallet-premium.css`, driven by hook classes (`gh-wsheet*`, `gh-wstep*`, `gh-wcard`, `gh-wconn`, `gh-waddr`, `gh-wstat*`, `gh-wledger`, `gh-wrow`).
* Withdraw sheet: grab handle, gradient π badge, numbered stepper with connecting rail and completed ticks, calmer inputs/focus rings, gradient primary buttons, softer banners.
* Wallet detail: card surfaces with consistent radius and elevation, tabular numerals, stat tiles, ledger rows with dividers, and the long address-verification paragraph collapsed under "How payout addresses are verified".
* Reduced-motion respected. No wallet logic, copy or data flow changed.

## Not done in this run
Home, Discover, Messages, Communities and Profile received only the shared type and tap polish; their layouts are unchanged. Nothing here was rendered on a device from this workspace.
