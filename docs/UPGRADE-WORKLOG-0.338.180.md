# Upgrade worklog — 0.338.180 / RUN527

1. Re-opened the generated RUN526 platform checkout archive and inspected the shared orchestration, PI debit transport, SQL migration, marketplace route and current domain purchase paths.
2. Preserved RUN524 as the user-designated source baseline; RUN526 remains a generated intermediate artifact rather than a replacement source-of-truth designation.
3. Audited the PI earnings ledger schema and balance derivation; confirmed available debits reduce the available bucket and that the existing earnings advisory lock is shared with reserve/settle operations.
4. Kept PI earnings spend as a service-role-only append-only ledger event with payload-bound idempotency and no direct Pi Network wallet interaction.
5. Extended the shared orchestration purpose map for Messaging Premium while preserving its server-owned product catalog price and GHC-only product policy.
6. Routed Messaging Premium durable GHC spending through `executePlatformInternalSpend`; retained the explicit non-production memory fallback and no-success-without-ledger behavior.
7. Updated the existing single-flight/reference-order regression contract to recognize the shared orchestrator call.
8. Updated the PI candidate migration purpose allow-list without changing the migration's `REVIEW_REQUIRED / HOLD_VALIDATION` status.
9. Regenerated the canonical migration inventory, verified 251 unique migration source files, and synchronized release manifests.
10. Synchronized package, lockfile, in-app release identity, README, project truth, source-of-truth and current build context to `0.338.180`.
11. Added release notes and this versioned worklog; production release status remains NOT APPROVED.
12. Ran focused checkout, Pi scope, Success Moments, marketplace transparency, release hygiene, dependency-lock, migration naming and release-integrity checks.

## Verification status

This is a source-only verification scope; no live database, provider, deployment or Mainnet operation was performed.

- Platform checkout contract: 22 assertions passed.
- Pi payment scope: 7/7 passed.
- Success Moments: 34/34 passed.
- Marketplace transparency: 12/12 passed.
- Release hygiene: 17/17 passed.
- Run #300 release integrity: 22/22 passed.
- Migration inventory: 251 files synchronized; clean migration naming passed.
- Full `npm run verify:static`: passed after updating legacy source-contract checks to recognize the shared orchestrator call path.
- TypeScript, lint and Next.js production build: not run to completion. Runtime available is Node 22.16.0; project requires Node 24.15.0 and dependencies are not installed.
- Supabase/Testnet: no migration applied and no database mutation performed.
- Pi provider/Mainnet: no provider or Mainnet setting changed.
