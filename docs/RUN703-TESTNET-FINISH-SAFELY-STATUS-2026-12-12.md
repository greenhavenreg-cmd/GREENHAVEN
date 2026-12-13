# RUN703 — Testnet Finish-Safely Status (2026-12-12)

## Source and scope
- Source baseline: `GREENHAVEN-0.338.282-RUN701-MEMBERSHIP-STATS-TESTNET-AUDIT-2026-12-12.zip`.
- Target Testnet Supabase project ref: `jhlsjnmfpakvibuuoygx` (`greenhavenreg-cmd's Project`, ACTIVE_HEALTHY).
- Target Vercel project: `greenhaven-testnet` (`prj_16pxyeNEBw7UPbiotf1xGmMnsTU5`), Preview environment scoped to Git branch `testnet`.
- Mainnet project was not mutated.

## Completed in this pass
1. Applied additive migration `20261212190000_run701_platform_and_community_membership_statistics` to Testnet. Supabase recorded it at remote version `20261212203721`.
2. Called `public.gh_membership_statistics(NULL, NULL, NULL)` successfully. At query time the aggregate reported 6 profile rows, first timestamp `2026-11-25T06:45:00.091+00:00`, latest timestamp `2026-12-12T19:37:56.765+00:00`. This is a profile-table count, not a claim that every auth account has a profile.
3. Regenerated the source migration inventory and synchronized the source manifest, verified manifest, checklist and Testnet apply order.
4. Reconciled the additional Testnet-only statistics migration into the Mainnet review overlay as explicitly excluded from the Mainnet candidate.
5. Updated source inventory expectations to 279 Testnet migrations + 1 isolated Mainnet migration (280 combined SQL files).
6. Verified migration layout, manifest, and RUN700 plan reconciliation checks after the updates.

## Checks observed passing
- `scripts/check-run701-membership-statistics.mjs`: 10/10.
- `scripts/check-run645-economic-integrity.mjs`: 21/21.
- `scripts/check-run688-testnet-pi-bonus-ghc-membership.mjs`: 15 assertions.
- `scripts/check-run534-curation-reward-consent-and-dismissal.mjs`: 13/13.
- `scripts/check-run460-referral-read-hardening.mjs`: 8/8.
- `scripts/check-run657-payout-execution-defaults.mjs`: 7/7.
- `scripts/check-run694-mainnet-payout-isolation.mjs`: 16/16.
- `scripts/check-run701-pi-subscription-service-631.mjs`: passed.
- `scripts/check-supabase-migration-layout.mjs`: passed, Testnet=279 / Mainnet=1.
- `scripts/check-migration-source-manifest.mjs`: 280/280.
- `scripts/check-run700-plan1-4-reconciliation.mjs`: 19/19.

## Blockers — do not claim release-ready
- The following Testnet Preview secrets are configured as empty values: `SUPABASE_SERVICE_ROLE_KEY`, `PI_WALLET_PRIVATE_SEED`, `PI_EARNINGS_EXECUTOR_KEY`, `PI_API_KEY`, `GHC_PIN_PROOF_SECRET`. Do not replace these with placeholders. The Supabase service-role key must come from the exact Testnet project; Pi API key and wallet seed must come from the correct Testnet app/wallet. Executor and PIN proof secrets must be provisioned securely.
- No A2U payout was executed. Provider-side payout receipt, idempotency/recovery, and ledger reconciliation remain unverified.
- Source code and migration changes have not been pushed to GitHub, and no Vercel redeployment was triggered. Do not deploy the archive's source via a Git deployment until the exact source commit is present on the intended `testnet` branch.
- Full Next.js build and TypeScript typecheck remain unrun: current container Node is `22.16.0`, project pins Node `24.15.0`, and fetching a Node 24 runtime timed out. `node_modules` is absent.
- The statistics endpoint should be tested on the redeployed app after source sync. Migration application alone does not publish the API/UI source changes.

## Safety boundaries
- Automatic A2U execution remains disabled.
- Mainnet project, environment, wallet and migration history remain untouched.
- No reward issuance, GHC policy, eligibility, ledger balance or payment records were altered as part of this migration pass.
