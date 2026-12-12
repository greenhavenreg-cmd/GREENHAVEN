# GREENHAVEN upgrade worklog — 0.338.278 / RUN698

- Parent: RUN697 / 0.338.277.
- Scope: Plan 5 full verification only.
- Added CI acceptance contract and regression checks; wired into static and prebuild gates.
- Corrected separation between static verification and final package hash verification; Plan 6 owns final packaging hashes.
- Targeted checks recorded in `docs/releases/RUN698-PLAN5-FULL-VERIFICATION-2026-12-12.md`.
- Full candidate acceptance remains open: exact Node 24.15.0 CI, clean dependency install, full static suite, typecheck, lint, safety scan, production build, zero-finding online npm audit, Testnet Preview and browser/Pi Browser acceptance.
- No migrations, live environment changes, deployments, financial actions, GitHub pushes or merges.
- Mainnet remains NOT APPROVED.

## Scope

- This is a source candidate, not a production release. It carries forward the wallet-upgrades scope, financial authorization and execution controls, and the guarded `createPiEarningsPayoutRequest` flow without changing financial execution policy.
- This candidate does not certify Node 24 because the local runtime is Node 22.16.0; exact Node 24.15.0 CI remains required.
- PostgreSQL 17 disposable integration and migration rehearsals remain outstanding; no live database state is inferred from source checks.
