# GREENHAVEN upgrade worklog — 0.338.282 / RUN700 migration automation

**Source archive:** `GREENHAVEN-0.338.282-TESTNET-SUPABASE-RECONCILIATION-2026-12-12.zip`  
**Disposition:** Local review candidate only. No Supabase migration, migration repair, Vercel setting, deployment, GitHub push or merge was performed.


## Scope

This is a local source candidate, not a production release. It carries forward the RUN692 wallet-upgrades implementation and preserves financial authorization and execution controls, including the server-side `createPiEarningsPayoutRequest` boundary; this migration automation work does not loosen payout, withdrawal, Pi, GHC or Mainnet execution safeguards.

## Implemented

- Reconciled the repository inventory into 278 Testnet migration files plus one isolated Mainnet-only file; regenerated the 279-row source manifest, checklist, verified manifest and Testnet review order.
- Rebuilt the RUN684 Mainnet review overlay so it covers all 279 source SQL files. RUN701 and RUN702 are explicitly excluded from the Mainnet candidate and carry their exact source hashes.
- Added exact generated-history aliases for Testnet RUN701 (`20261212172733`) and RUN702 (`20261212172826`). The migration reconciler excludes Mainnet-only SQL from Testnet pending candidates but still rejects a Mainnet-only record found in Testnet history.
- Added a source-layout validator and five regression cases, wired into `verify:static` and `prebuild:checks`.
- Added a Testnet-branch GitHub Actions workflow that validates source boundaries and captures read-only Testnet migration history only. It has no apply step and uses only Testnet credentials.
- Added a separate manual-only Mainnet source gate workflow; it validates the Mainnet overlay, RUN679 gap and RUN684 hold without connecting to Mainnet or reading Mainnet secrets.
- Synchronized active app/release identity and current documentation to package version `0.338.282`.
- Recorded the live schema comparison, extension differences, advisor findings and remaining migration blockers in `docs/backend/SUPABASE-MIGRATION-AUTOMATION-AND-LIVE-RECONCILIATION-2026-12-12.md`.

## Verification completed

- Migration layout validation: PASS.
- Migration layout regression: 5/5.
- Mainnet release gate: PASS (source-only, no DB connection).
- Migration inventory generation/check: PASS, 279 source SQL files (278 Testnet + 1 Mainnet-only).
- Migration source manifest, verified manifest, checklist and Testnet apply order: PASS, 279/279.
- RUN700 migration reconciler regression: 14/14.
- RUN700 Plans 1–4 source reconciliation: 19/19.
- RUN671 Mainnet profile guard: 11/11.
- RUN684 Mainnet boundary checks: 28/28.
- Phase 12 final release readiness: 28/28.
- Phase 21 private-surface migration/source contract: PASS.
- Phase 23 migration integrity: PASS (278 canonical migrations; 564 SECURITY DEFINER definitions).
- Phase 24 final release review: PASS.
- Phase 26 wallet-ledger resilience: 17/17.
- Project truth: 11/11; RUN300: 22/22; RUN301: 20/20; Phase I strategic foundations: 15/15.
- Phase A Premium: 29/29; RUN701 Pi service 631 verification contract: PASS; route ownership: 219/219; documentation hygiene: PASS.
- RUN696 Plans 1–4 evidence contract with full SHA-256 verification: 17/17.

## Full-suite limitation

`npm run verify:static` was attempted repeatedly while adapting legacy migration-count assumptions to the new two-directory inventory. An earlier attempt exceeded the 240-second execution window. The latest run reached RUN667 and exited with `ERR_MODULE_NOT_FOUND`: the archive has no `node_modules`, and the `typescript` package required by `scripts/check-frontend-button-semantics.mjs` was unavailable. Targeted checks listed above passed, but the complete static suite is not claimed as passed. Local runtime is Node 22.16.0 (project requires 24.15.0); Docker and the Supabase CLI are also absent, so local PostgreSQL 17 rehearsal was not possible.

## Still blocked

- Full source-to-history reconciliation for all 270 Testnet and 127 Mainnet history records.
- Recovery and hashing of the missing original RUN679 Mainnet SQL; never replay the remote RUN679 record.
- Classification and compatibility review of 88 Testnet-only tables, 12 Mainnet-only tables and eight shared-table definition differences.
- Disposable PostgreSQL 17 bootstrap/upgrade/rollback and financial concurrency rehearsals.
- Exact-candidate Node 24.15.0 dependency install, static suite, typecheck, lint, audit and Next.js production build; the local runtime is Node 22.16.0 and dependencies are not installed; this does not certify Node 24.15.0 build, typecheck or lint behavior.
- GitHub write permission, exact-candidate CI, Testnet deployment and browser/Pi Browser acceptance.
- Mainnet approval remains `NOT_APPROVED`.

The final release packager remains fail-closed until Plans 1–5 are closed with verifiable evidence. This worklog and its source manifest do not claim a production release.
