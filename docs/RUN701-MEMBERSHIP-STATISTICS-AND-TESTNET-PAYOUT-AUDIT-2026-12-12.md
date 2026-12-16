# RUN701 — Membership statistics and Testnet payout/reward audit

## Changes in this archive

- Added `GET /api/community-statistics`, an authenticated, rate-limited, no-store aggregate endpoint backed by `gh_membership_statistics`.
- Added an additive Supabase migration for platform registration totals and community active-membership history. The RPC returns aggregate counts and first/latest timestamps only; it does not return member identities. Execution is service-role-only.
- Added a compact rotating Feed growth card with total, daily and rolling-period counts. The card refreshes periodically and can be dismissed. The Feed remains usable if statistics are unavailable.
- Added community-specific membership history and selectable Today / 7 days / 30 days / 3 / 6 / 12 months / all-time ranges.

## Data semantics and limitations

Platform totals use `gh_user_profiles.created_at`, which is the canonical profile creation timestamp in this archive. It is a proxy for platform registrations; accounts that exist without a profile row are not counted. Community history uses `gh_community_members.joined_at` and counts only rows whose current status is `active`. Since departed or banned memberships are excluded from the current active total, this is not a count of every historical join event. Backfilled timestamps are only as accurate as the underlying stored records.

The live Testnet migration registry records this source migration under generated remote version `20261212203721` and name `20261212190000_run701_platform_and_community_membership_statistics`. The exact alias is now explicit in `config/migration-reconciliation-policy.json`; this reconciles the history identifier only and does not prove the deployed SQL effects match the source. Do not replay the migration. The endpoint is usable only if the RPC and grants are present and match the source contract; verify with read-only schema/RPC checks before relying on live statistics.

## Testnet A2U execution finding

The connected Vercel `greenhaven-testnet` project has the manual payout request/execution flags enabled for the `testnet` Preview target and unattended execution disabled. However, the required secret variables are present with empty values in the current project configuration: `SUPABASE_SERVICE_ROLE_KEY`, `PI_WALLET_PRIVATE_SEED`, `PI_EARNINGS_EXECUTOR_KEY`, `PI_API_KEY`, and `GHC_PIN_PROOF_SECRET`. This prevents a safe end-to-end payout. The code correctly refuses to reserve user funds while required execution readiness is missing.

Do not populate these with generated or placeholder values. The operator must supply the correct Testnet-only credentials, confirm the Supabase service role is from the Testnet project, and redeploy. Then verify a small authorized Testnet payout end-to-end, including provider receipt/read-after-write confirmation and ledger reconciliation. No real payout was attempted by this archive work.

## Reward/economy audit

Existing static checks confirm:

- Curation does not issue a direct vote reward; redistribution requires explicit consent and uses the atomic server-side path.
- Referral attribution is account-serialized, bounded, idempotent, and rejects self-referral and inviter replacement.
- Registration reward is an explicit user claim, server-calculated, Testnet-gated and idempotent; applying the migration does not auto-credit accounts.
- Membership entitlements require server authority and verified payment intent; GHC spend is not itself an entitlement grant.
- Mainnet payout isolation remains fail-closed.
- Activity rewards use the existing Testnet unlock logic; this is a static contract audit, not a live reward issuance test.

## Validation performed

- `scripts/check-run701-membership-statistics.mjs`: 10/10 passed.
- `scripts/check-run657-payout-execution-defaults.mjs`: 7/7 passed.
- `scripts/check-run694-mainnet-payout-isolation.mjs`: 16/16 passed.
- `scripts/check-run686-testnet-full-feature-profile.mjs`: passed.
- `scripts/check-run645-economic-integrity.mjs`: 21/21 passed.
- `scripts/check-run534-curation-reward-consent-and-dismissal.mjs`: 13/13 passed.
- `scripts/check-run473-post-curation-audit.mjs`: passed.
- `scripts/check-registration-bonus.mjs`: 18/18 passed.
- `scripts/check-run397-membership-rewards-referral.mjs`: 16/16 passed.
- `scripts/check-run559-membership-production.mjs` and `scripts/check-run560-membership-entitlement-hardening.mjs`: passed.
- `scripts/check-run561-membership-benefit-integration.mjs`: 130/130 passed.
- The canonical inventory contains 279 Testnet source migrations. The live registry has a matching generated record for the membership-statistics migration, now represented by an exact alias; this does not resolve the broader record-by-record migration reconciliation or prove SQL-effect equivalence. Keep the release gate closed until the full live diff and migration-effect checks pass.

A full Next.js build/typecheck and live Supabase migration execution were not completed in this pass. The payout remains blocked until the required Testnet secrets are populated by the operator and the dedicated Testnet migration is applied.
