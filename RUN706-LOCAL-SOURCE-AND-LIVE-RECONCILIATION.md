# RUN706 — Local Source / Live Testnet Reconciliation

Date: 2026-12-12
Baseline: `GREENHAVEN-0.338.282-RUN703-TESTNET-STATS-MIGRATION-RECONCILED-2026-12-12.zip`

## Local-only boundary

This is a local working copy. No GitHub push, merge, Vercel deployment, or live SQL migration was performed in this run. Do not interpret this report as approval to execute payouts.

## Verified source and environment facts

- Package version remains `0.338.282`; dependency manifests and lockfile are preserved.
- `.nvmrc` pins Node `24.15.0`; package engine requires `^24.15.0`.
- Canonical Testnet source directory currently contains **279 SQL migration files**.
- The connected Testnet Supabase project ref is `jhlsjnmfpakvibuuoygx`; its migration registry currently reports **271 records**.
- A fresh record-by-record mapping maps **270** of the 271 live records to unique source files and leaves one duplicate RUN406 row unresolved. Nine source files have no unique Testnet mapping; seven remain review/validation candidates and two auth-control-plane migrations are documented as Mainnet-applied only. The raw count difference of **8** is not an apply list.
- The local policy now explicitly maps observed generated Testnet aliases, including RUN701 (`20261212172733`), RUN702 (`20261212172826`), membership statistics (`20261212203721`), and prior generated migration names. The duplicate RUN406 row at `20261125075936` remains unresolved by design. These aliases do not establish checksum/effect equivalence.
- Vercel project `greenhaven-testnet` is connected to the expected repository/branch `greenhavenreg-cmd/GREENHAVEN` / `testnet`. The latest deployment queried was READY, but this local source has not been pushed and that deployment must not be assumed to contain these local changes.

## Live ledger record counts (read-only)

| Table | Rows |
|---|---:|
| `gh_earnings_ledger_entries` | 64 |
| `gh_pi_earnings_payout_requests` | 29 |
| `gh_earnings_reward_attempts` | 0 |
| `ghc_curation_reward_claims` | 0 |
| `ghc_referral_rewards` | 0 |
| `ghc_membership_entitlements` | 2 |
| `ghc_membership_entitlement_events` | 2 |
| `ghc_claim_streak_state` | 5 |
| `gh_ad_verification_events` | 0 |

Payout status breakdown observed: 9 `paid`, 20 `released`; earnings-ledger status breakdown: 26 `available`, 9 `paid`, 29 `reserved`. These are status labels only. A `paid` label is not by itself provider receipt verification; a `released` row is not evidence of recipient payment. No payout was attempted.

## Required safe sequence

1. Export an exact live Testnet migration snapshot from the connected Supabase project and run `scripts/reconcile-run700-migration-history.mjs` against that snapshot and a separately reviewed Mainnet snapshot. Resolve every unmatched, duplicate, or aliased row. Never blindly replay missing-looking SQL.
2. Repair the verified local source/build defects, then run the full regression, typecheck, lint, and production build on Node 24.15.0. The available runner here has Node 22.16.0, which the project's guard correctly rejects; do not bypass the guard.
3. Configure Testnet secrets in Vercel's secure environment-variable UI only. Required names previously identified: `SUPABASE_SERVICE_ROLE_KEY`, `PI_API_KEY`, `PI_WALLET_PRIVATE_SEED`, `PI_EARNINGS_EXECUTOR_KEY`, `GHC_PIN_PROOF_SECRET`. Do not place secret values in source control, logs, or this report.
4. Exercise rewards, registration claims, membership purchases, and withdrawals with dedicated Testnet accounts and reconcile authoritative provider results to idempotent ledger entries. Do not mint balances or mark a payout paid based solely on client/API success.
5. Only after baseline gates pass, implement the supported Pi interstitial flow and prepare the loading-banner placement in the Pi Developer Portal. Keep rewarded-ad credits disabled until server-side Pi verification is implemented and approved.

## Readiness

Not release-ready. Migration source-layout and focused RUN700/RUN701 regression checks passed. The exact RUN701 membership-statistics remote alias and prior generated Testnet aliases have been added to the local policy and guarded by tests. Source-to-history mapping is 270/271 with one duplicate record intentionally unresolved; seven Testnet source migrations remain held for review and two auth-control-plane migrations are documented as Mainnet-only. SQL-effect verification, Node 24.15.0 full build, secure credential provisioning, and end-to-end financial acceptance remain open. This report records the current state and is not a substitute for those tasks.
