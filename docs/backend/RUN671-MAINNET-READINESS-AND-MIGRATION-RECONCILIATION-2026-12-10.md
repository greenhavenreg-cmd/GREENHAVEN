> **SUPERSEDED BY RUN676 (2026-12-11):** This document is a historical snapshot and must not be used as the current Mainnet state. The live Mainnet project now records 126 migration-history rows and 104 public tables with RLS enabled. See `docs/releases/RUN676-MAINNET-SOURCE-RECONCILIATION-2026-12-11.md` and `MAINNET-CANDIDATE-README.md` for the current read-only reconciliation.

# RUN671 — GreenHaven Mainnet preparation and migration reconciliation

**Date:** 10 December 2026  
**Source:** `GREENHAVEN-0.338.269-RUN670-VERCEL-IDENTITY-TEST-FIX-2026-12-10-1.zip`  
**Candidate version:** `0.338.269` (RUN669 baseline + RUN670 test-harness patch)  
**Mainnet Supabase:** `zvxymzwahfafeuyxvpzz` (`eu-west-1`, PostgreSQL 17.12.0.002)  
**Vercel project:** `greenhaven` (`prj_65rIFM3PyVadeM85CloaK2Lm21VL`)  
**Decision:** **HOLD — Mainnet schema and Production runtime are not ready.**  
**Scope:** Read-only live inspection, source-level migration classification, and a non-secret Mainnet environment profile update. No live SQL migration, Vercel environment mutation, wallet operation, or payment was performed.

## 1. Live Supabase Mainnet snapshot

Verified directly against project `zvxymzwahfafeuyxvpzz`:

- Project status: `ACTIVE_HEALTHY`.
- Region: `eu-west-1`.
- PostgreSQL: `17.12.0.002`.
- Migration history: **0**.
- GreenHaven application tables in `public`: **0**.
- Public views: **0**.
- Storage buckets: **0**.
- Edge Functions: **0**.
- Current security/performance/health advisor checks: complete; no warning-level findings returned.

The clean advisor result is not a security certification: there are no application tables or policies to assess. Storage is not provisioned. `gh-media` must be created as a **private** bucket only after the schema and storage policy plan are validated.

## 2. Live Vercel Production snapshot

- Latest deployment: `dpl_91Z6Xocxfaf4ihiaJ4tagLhhN3sW`.
- Target: `production`.
- State: **ERROR**.
- Git branch / commit: `main` / `e6274a144dbbdfd90c2d5aca5574ddec42456a83`.
- A separate deployment of the same commit is `READY` with `target=null` (Preview); it is not Production.
- Project Node runtime setting: `24.x`.
- Project `live` flag: `false`.

The Production environment has 31 variables, but the following Mainnet runtime inputs are absent: `SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_PI_CLIENT_ID`, and `PI_API_KEY`. The present network selectors remain Testnet (`PI_NETWORK=testnet`, `NEXT_PUBLIC_PI_SANDBOX=true`, `GHC_ENV=testnet`, `PI_A2U_TESTNET_ONLY=true`). A2U/payout/withdrawal execution switches remain disabled, and `GHC_ALLOW_DEV_AUTH=false`.

No Production environment variables were changed because the database has not been installed and the required Mainnet Pi credentials have not been supplied. Setting the network selectors before the durable Mainnet database and keys exist would create a broken Production configuration.

## 3. Source archive verification

- ZIP integrity: passed.
- Entries: 4,175.
- Canonical SQL migrations: **274**.
- Migration inventory classes: 125 `REQUIRED`, 146 `REVIEW_REQUIRED`, 1 `REQUIRES_APPROVAL`, 2 `PROPOSAL`.
- RUN441 identity static contract: **21/21**.
- RUN441 identity runtime test: **34 assertions passed**, with inherited Vercel/GHC Production markers present in the parent process.
- RUN449 root environment-template contract: **6/6**.
- RUN671 Mainnet profile guard: **10/10**.
- Prebuild dry-run: **627 checks discovered; no checks executed by the dry-run**.
- Migration release-readiness static check: passed.
- Clean migration uniqueness check: **274 unique 14-digit SQL migrations**.
- Migration inventory synchronization: passed.
- Structural inventory generated: 316 signals across the 274 files.

The new RUN671 Mainnet profile guard passed **10/10** and is wired as the first prebuild check. The prebuild dry-run discovered **627 checks** (dry-run only). The full prebuild was attempted but stopped immediately because the available local runtime is Node `22.16.0`; `package.json` requires Node `^24.15.0`. `npm run verify:static` ran through the RUN604 checks before the 300-second command timeout; a continuation passed the RUN597–RUN667 checks and then stopped at `check-frontend-button-semantics.mjs` because the `typescript` dependency is not installed. Dependencies are not installed in this review environment. Therefore full prebuild, full static suite, typecheck, lint, `npm audit`, and Next.js production build are **not certified**.

## 4. Mainnet migration reconciliation

The full per-file review overlay is `supabase/MAINNET-MIGRATION-REVIEW-RUN671-2026-12-10.csv`.

| Mainnet decision | Count | Meaning |
|---|---:|---|
| `MAINNET_REVIEW_REQUIRED_NOT_APPROVED` | 119 | Source class `REQUIRED`; still not approval to auto-apply. |
| `HOLD_FOR_DISPOSABLE_PG17_REHEARSAL` | 143 | Must be inspected and rehearsed against a disposable PostgreSQL 17 database. |
| `EXCLUDE_FROM_MAINNET_CANDIDATE` | 9 | Testnet-specific or explicitly Testnet-only files; do not include in Mainnet bootstrap. |
| `HOLD_FOR_EXPLICIT_APPROVAL` | 1 | Requires separate approval. |
| `DO_NOT_APPLY_WITHOUT_WRITTEN_APPROVAL` | 2 | Proposal-only files. |

### Nine files that must not be treated as Mainnet-approved

1. `20261022010070_ghpv_calibration_bounds.sql` — its deployment note says Testnet-only.
2. `20261022010099_ENSURE_social_engagement_rpcs.sql` — manual ENSURE/repair script, header limits it to disposable PostgreSQL/Testnet.
3. `20261030010004_pi_earnings_payout_execution_worker.sql` — payout RPC rejects any network other than `Pi Testnet`.
4. `20261030010005_pi_earnings_payout_worker_lease_heartbeat.sql` — payout RPC rejects any network other than `Pi Testnet`.
5. `20261118194252_testnet_a2u_network_fence.sql` — adds database CHECK constraints requiring `Pi Testnet`; incompatible with Mainnet payout rows.
6. `20261125130000_run397_testnet_registration_bonus_100_pi.sql` — explicit Testnet-only 100 PI campaign/backfill.
7. `20261022010113_pi_a2u_sdk_execution_orchestration.sql` — A2U orchestration explicitly labelled Testnet-only.
8. `20261029010004_pi_cashback_testnet_a2u_payouts.sql` — Testnet-only cashback A2U payout domain.
9. `20261125150000_run405_registration_backfill_account_discovery.sql` — operator-only Testnet registration backfill discovery.

Other `REVIEW_REQUIRED` migrations also contain Testnet-specific notes or dependencies. They remain held in the per-file CSV. The source's `REQUIRED` label means candidate for review only.

### Structural risk inventory

Static lexical scan of all 274 migrations found:

- 613 `SECURITY DEFINER` function definitions.
- 203 `ENABLE ROW LEVEL SECURITY` statements; zero `FORCE ROW LEVEL SECURITY` statements.
- 171 policy creation statements.
- 208 DROP statements, 54 DELETE statements, and 3 TRUNCATE statements.
- 8 dynamic SQL execution signals.
- 160 files flagged for data-mutation review; 102 for destructive-DDL review.

These are review signals, not proof of unsafe SQL. Each affected file requires contextual inspection, object/role/ACL verification and disposable PostgreSQL execution. The full dependency graph has not yet been proven.

**Do not** run `supabase db push`, migration repair, replay, squash, or hand-edit migration history. The target Mainnet has no migration history, but that does not make the entire mixed Testnet candidate safe for bulk application.

## 5. Mainnet environment profile prepared

`config/mainnet.env.example` now includes:

- The exact Mainnet Supabase endpoint for both `SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_URL`.
- `GH_MEDIA_BUCKET=gh-media`.
- A blank `NEXT_PUBLIC_PI_CLIENT_ID` placeholder for the Pi Developer Portal Mainnet app.
- Explicit `PI_NETWORK=mainnet`, `NEXT_PUBLIC_PI_SANDBOX=false`, `PI_ENV=production`, `GHC_ENV=production`, `GHC_SERVER_MEMORY=0`, and `PI_PLATFORM_API_URL=https://api.minepi.com`.
- All money-moving switches remain fail-closed.
- All privileged credentials remain blank.

This is a prepared template, not a deployed Vercel configuration. `SUPABASE_SERVICE_ROLE_KEY`, Pi API keys, wallet seed, executor key, cron secret and identity proof secrets must be newly provisioned and stored as encrypted/sensitive Production variables. Never reuse Testnet credentials.

## 6. Required completion sequence

1. Install Node `24.15.x` and dependencies; run the complete prebuild, static suite, typecheck, lint, `npm audit`, and production build.
2. Create/review a disposable PostgreSQL 17 rehearsal environment with Supabase platform objects/extensions matching the target.
3. Resolve the full 274-file migration dependency graph; inspect every destructive/data-mutation/SECURITY DEFINER/RLS/trigger signal; remove the six Testnet-specific files from the Mainnet candidate and resolve all held classifications.
4. Generate a separately versioned Mainnet bootstrap set from only approved, rehearsed migrations. Run clean-install assertions, RLS/ACL checks, identity/session tests, GHC ledger invariants, Pi payment-intent tests, and concurrency/recovery acceptance.
5. Back up the empty Mainnet project, apply approved migrations one at a time, verify each migration and record the exact migration history. Do not execute registration backfills or money movements.
6. Provision private `gh-media` (50 MiB) and validate owner-scoped server-mediated storage access. No public bucket and no broad client object policies.
7. Supply the Pi Mainnet app ID/API key and new Supabase server credential. Configure Vercel Production with Mainnet values only after the database exists and passes postflight.
8. Push the corrected source to GitHub `main`, obtain a successful Vercel **Production** deployment, then run production health/readiness and Pi Browser sign-in smoke tests.
9. Keep A2U, withdrawals, GHC payouts, rewards settlement, referral settlement and all live money execution disabled until wallet/provider approvals, funding, receipt evidence and dual-control sign-off are independently verified.

## 7. Actions not performed

- No Mainnet migration applied.
- No storage bucket created.
- No RLS or database grants changed.
- No Vercel environment variable changed.
- No GitHub push or Vercel deployment created.
- No Pi payment, wallet transfer, GHC mint, payout or backfill executed.

**Final decision: Mainnet candidate prepared and source-level blockers identified; NOT Mainnet-ready and NOT approved for live money movement.**
