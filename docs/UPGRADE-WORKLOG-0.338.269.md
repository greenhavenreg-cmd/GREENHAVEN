# Upgrade worklog — RUN657 (`0.338.269`)

**Date:** 2026-12-08  
**Parent candidate:** RUN656 (`0.338.268`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Status:** source-only Testnet hardening candidate; production NOT APPROVED

## Scope

RUN657 is the payout-safety and full-audit follow-up to RUN656. It preserves all RUN656 Discovery, Connect and Match changes and corrects an unsafe default in the shared Testnet operator-flag helper.

## Scope implemented

RUN657 hardens the financial execution boundary. It inherits RUN656 pair advisory lock relationship transitions, locationDiscoveryEnabled privacy gating, and transactional outbox producers/consumers. It preserves the existing wallet/economy rule that no payout request may reserve funds unless the payout settlement and release path is ready. RUN656 source implementation is documented in `docs/UPGRADE-WORKLOG-0.338.268.md` and `docs/RUN656-VALIDATION-REPORT.md`.

## Implemented changes

1. Added a fail-closed default set for `PI_EARNINGS_PAYOUT_REQUESTS_ENABLED`, `PI_EARNINGS_PAYOUT_EXECUTION_ENABLED` and `PI_EARNINGS_AUTO_EXECUTE`. A Testnet runtime alone no longer turns these financial controls on.
2. Explicit operator values still win: a configured `false` disables the flag; a configured `true` enables only that flag, subject to the separate Testnet/Production fence in `a2uTestnetGate`.
3. The payout processing endpoint now independently requires both `PI_EARNINGS_PAYOUT_EXECUTION_ENABLED` and `PI_EARNINGS_AUTO_EXECUTE` before forwarding a request to the execution worker.
4. The execution worker retains its own Testnet-only execution gate.
5. The dedicated Testnet profile now keeps payout request intake, execution and automatic execution disabled. The current request endpoint immediately reserves funds, so request intake remains off until a reviewed non-reserving request/approval workflow and a settlement/release worker can be exercised safely.
6. Updated RUN444/RUN450/RUN451/RUN512 regression contracts to enforce the explicit payout safety boundary.
7. Added RUN657 static and runtime checks for fail-closed defaults, explicit approval, independent auto-execution approval and the Production fence.
8. Corrected stale legacy static assertions that still expected the pre-RUN656 notification and Marketplace review implementation. The updated assertions now validate the atomic outbox state contract and the durable verified-purchase review API/SQL contract.
9. Corrected the README production-status marker required by the release gate and kept RUN547 as the accepted baseline.

## Live Testnet audit — read-only

- Connected Supabase project: `jhlsjnmfpakvibuuoygx`, ACTIVE_HEALTHY, PostgreSQL `17.12.0.000`, region `eu-west-1`.
- Remote migration history: 256 rows; latest version `20261203024545` (`run572_feed_view_count_hydration`).
- Source inventory: 274 canonical migrations. Raw count difference is 18, but this is not a simple 18-migration backlog: the repository documents generated-version aliases for several applied logical migrations and the duplicate RUN406 history row. Exact source-version/name/effect reconciliation remains mandatory; do not use `db push`, migration repair, replay or manual history edits to force alignment.
- The live public schema contains 173 tables; the source migration contract counts 184 executable tables. All 173 live public tables have RLS enabled.
- Supabase reports 37 informational `rls_enabled_no_policy` findings. Read-only privilege inspection confirms none of those 37 tables grants direct SELECT/INSERT/UPDATE/DELETE to `anon` or `authenticated`; they are consistent with server-only tables. Do not add generic client policies to suppress the linter.
- Catalog checks: zero public tables without RLS; zero SECURITY DEFINER functions without a fixed `search_path`.
- Supabase advisor run: no warning- or critical-severity findings. Informational unused-index findings require query-workload evidence before any index removal.
- The connected database does not contain `gh_domain_outbox` or `gh_outbox_enqueue`; RUN598/RUN655/RUN656 prerequisites are not ready on the live target. RUN656 migration remains REVIEW_REQUIRED and unapplied.
- Vercel project `greenhaven` is configured for Next.js and Node 24.x; its latest `testnet` branch deployment was `READY` at commit `81a553dd81182530b7dc8a70c48fdcd2fd7c4ac1` (the deployment predates this local RUN657 source package). The latest build log reports successful completion in about five minutes. No runtime error/fatal logs were returned for the most recent 50-minute window.
- The `testnet` Preview branch environment initially had all three Pi earnings payout request/execution/auto-execution switches set to `true`. RUN657 changed all three to `false` in Vercel Preview for the `testnet` branch and verified the saved values. This changes environment configuration for future builds/deployments; the already-existing READY deployment was not redeployed. No Production environment variables were changed.
- The environment inventory surfaced a `readable-secret` security annotation on `GHC_OPERATOR_RECONCILE_KEY`; its value was not decrypted or exposed. Review its Vercel visibility and rotate it if it is broader than the intended operator boundary.
- Supabase returned no deployed Edge Functions. The extension listing shows `pg_cron`/`pg_net` available but not installed; Vault and pgcrypto are installed. No worker, cron or extension activation was performed.
- Vercel/GitHub connector discovery did not return the named project/repository in this session. No remote source, environment variable, deployment or domain was modified.

## Validation

- RUN657 static contract: 7/7.
- RUN657 runtime test: PASS (fail-closed defaults, explicit approvals, auto-execution separation and Production fence).
- RUN444 Testnet payment rails: 10/10.
- RUN450 wallet/withdrawal/membership/referral/mission contract: 17/17.
- RUN451 Testnet economy activation: 6/6.
- RUN512 Testnet profile parity: 48/48.
- RUN656 Discovery/Connect/Match: 35/35 plus runtime PASS.
- Full repository `npm run verify:static` completed successfully after all RUN657 and legacy-gate corrections: **8,883 PASS lines, zero FAIL lines**. The final run includes RUN657 static and runtime payout safety checks, RUN656 relationship checks and the migration/release gates.
- `npm run prebuild -- --dry-run`: **613 checks discovered**; dry-run only. Actual prebuild did not execute because the local Node runtime is below the declared engine.
- Modified payout route passed Node's TypeScript syntax check; RUN312 TypeScript repair contract: 28/28.

## Outstanding validation and operational gates

- The environment is Node `22.16.0`; the project requires Node.js 24.15.x (package engine `^24.15.0`). Node 24 and complete dependencies could not be installed because npm registry DNS resolution returned `EAI_AGAIN`.
- `node_modules` is incomplete. ESLint, full `tsc --noEmit`, Next.js production build and dependency audit were not certified.
- PostgreSQL/psql/pgbench are unavailable. RUN655/RUN656 SQL acceptance and block-vs-accept concurrency harnesses were not executed.
- Android, desktop, Pi Browser and multi-account browser E2E were not run.
- No Supabase migration, SQL mutation, financial operation, payout, Pi transfer, GitHub push or Vercel deployment occurred.

## Release decision

RUN657 is a source-only Testnet hardening candidate, not a production-certified release. RUN547 remains the accepted baseline. Mainnet remains untouched and not approved. Do not apply the migration backlog until exact migration-history mapping, schema effects, prerequisite ordering, disposable PostgreSQL acceptance and target-specific approval are complete.
