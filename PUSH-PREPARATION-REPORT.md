# GreenHaven Mainnet — push preparation report

Date: 2026-12-10
Source baseline: `0.338.269` from `GREENHAVEN-0_338_269-RUN673-MAINNET-LIVE-RECONCILIATION-2026-12-10.zip`
Target: GitHub `main` branch → Vercel Production → Mainnet Supabase

## Changes made

- RUN440 and RUN441 runtime tests explicitly clear inherited `VERCEL_ENV` and `GHC_ENV` after selecting `NODE_ENV=test`; production session durability remains fail-closed.
- Verified the existing RUN673 regression guard and its wiring in prebuild/typecheck.
- Replaced the reserved `module` loop identifier in the RUN651 runtime test with `workflowModule`.
- Updated Mainnet candidate documentation to reflect the RUN673 live reconciliation: 124 live migration-history rows, 102 public tables with RLS, 287 public functions, zero storage buckets, 199 source migrations unapplied, and 36 overwrite-risk migrations.
- Marked the older RUN670 zero-table statement as superseded and linked it to RUN673.
- Clarified that the Mainnet environment profile is not to be activated until live-only SQL is recovered and the remaining migrations are reconciled, rehearsed and applied safely.

## Focused verification

- RUN440 runtime under inherited Production markers: 7 assertions PASS.
- RUN441 runtime under inherited Production markers: 34 assertions PASS.
- RUN651 static contract: 20/20 PASS; runtime: 52/52 PASS.
- RUN657 payout defaults: 7/7 PASS; payout request/execution/auto-execution remain disabled.
- RUN449 root environment template: 6/6 PASS.
- RUN671 Mainnet profile guard: 10/10 PASS.
- RUN673 deployment-marker guard: PASS.
- Documentation hygiene: PASS.
- Dependency lock integrity: PASS.

## Not certified / push blockers

- Full prebuild, complete static suite, typecheck, ESLint and Next.js Production build were not run: available Node is 22.16.0; project requires `^24.15.0`. Dependencies are absent.
- `npm audit` could not reach `registry.npmjs.org`; existing dependency security findings remain unresolved/unverified.
- RUN673 confirms Mainnet is partially migrated, not fully reconciled: 124 live migration-history rows, 102 RLS-protected tables, 287 public functions, no storage buckets; 199 source migrations remain unapplied. Thirty-six could overwrite live Mainnet-hardened functions. Do not run bulk `supabase db push`.
- Production credentials, Pi Mainnet app credentials, Vercel Production environment, wallet approvals, backups, rehearsal, and real Production deployment verification remain operator gates.

## Release safety

This archive is a corrected Mainnet source candidate, **not approved for Production deployment or live money movement**. Keep all payout, withdrawal, reward settlement and automatic execution flags disabled. Do not apply migrations or deploy Production as part of this file-preparation step.


## Deployment target correction — 2026-12-10

The current Vercel project/domain mapping was re-read after the source archive was prepared.
Use `docs/DEPLOYMENT-TARGET-MATRIX-2026-12-10.md` as the current target map. Older deployment
identifiers and hostnames in historical audit records are retained as historical evidence and
must not be treated as current targets. This documentation correction does not change runtime
code, credentials, databases, GitHub, Vercel settings, or deployment state.


## Repackaging verification — 2026-12-10

The source package was independently unpacked and checked before this updated archive was produced:

- Original ZIP integrity, unique paths and safe path structure: PASS.
- Package/lockfile version parity (`0.338.269`): PASS.
- Canonical migration source count: 274.
- No credential-bearing `.env` files or local build artifacts: PASS.
- Repository secret-pattern scan: zero potential secret values.
- Documentation hygiene: PASS.
- RUN673 test deployment-marker isolation: PASS.
- RUN449 environment template: 6/6 PASS.
- RUN657 payout execution defaults: 7/7 PASS.
- RUN512 Testnet profile parity: 45/45 PASS.
- Vercel build hygiene: 17/17 PASS.
- RUN671 Mainnet profile guard: 11/11 PASS, including the corrected current Production hostname.

Full build certification remains blocked because the available runtime is Node 22.16.0 rather
than the required Node 24.15.x. No dependency installation, full typecheck, lint, fresh npm audit
or Next.js production build was completed. The updated archive therefore remains a source
candidate, not a certified deployment artifact.
