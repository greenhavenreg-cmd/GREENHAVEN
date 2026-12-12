# Upgrade worklog — 0.338.277 / RUN697

**Scope:** Continue Plans 1–4 hardening from the user-supplied RUN696 archive.
**Base candidate:** RUN696 / 0.338.276 (archive SHA-256 `28ea0eede32e17cba7f266986ffeacee6643d77045cfe9812dfa293b4742313e`).
**Disposition:** Local review candidate only; not pushed, merged, deployed or production-approved.

## Implemented

- Added a production environment purity gate that rejects active Testnet-only A2U flags, Testnet wallet unlocks, Testnet network selection and Pi sandbox mode when `VERCEL_ENV=production`, `GHC_ENV=production`, or the explicit Mainnet deployment profile is selected.
- Added eleven executable environment-matrix regression cases, including the stale `PI_A2U_TESTNET_ONLY=true` condition found in the RUN696 live report. The gate checks configuration only; it does not read secrets or call external services.
- Wired the checker and regression into both `verify:static` and `prebuild:checks`, so a contaminated production build fails before deployment. Preview/Testnet and local development remain permitted when explicitly classified as non-production.
- Corrected the Mainnet migration-history observation to 127 rows and removed unsupported numeric claims about source-mapped/unmatched rows. Those values are now explicitly unestablished pending SQL/effect-level reconciliation.
- Advanced package, lockfile, app, shared release parity and Mainnet release contract to `0.338.277` / RUN697.

## Verification status

- RUN697 environment purity regression: 9/9 (to be executed in this work session).
- RUN696 evidence contract: 17/17 including per-file SHA-256 manifest verification; RUN683, RUN684, RUN694, RUN689, RUN690, RUN679 and migration manifest remain targeted checks; Node 24.15.x full CI is still required for this modified candidate.
- Full dependency-backed TypeScript, lint, production build and online audit are not claimed as passed in the local Node 22.16.0 environment.

## Safety and remaining blockers

- No Supabase migrations or history edits.
- No Vercel environment changes or deployments. The stale live Production variable must be removed by an authorized operator; this code gate prevents a contaminated production build but does not clean the Vercel project.
- No wallet, payout, ledger or payment operation; no Git push, PR merge or Mainnet promotion.
- Migration reconciliation, disposable PostgreSQL 17 rehearsals, correct Testnet branch deployment, Mainnet deployment repair, and browser/device/Pi Browser acceptance remain open.

**Mainnet:** NOT APPROVED. **Financial execution:** fail-closed. **Release:** review candidate only.

## Scope and inherited financial controls

This source candidate inherits the RUN692 wallet-upgrades regression repair. It does not alter wallet-upgrades behavior, financial authorization, or execution controls. The `createPiEarningsPayoutRequest` path remains guarded by its independent Testnet-only network/sandbox/request/execution checks; no Mainnet payout path is enabled. No wallet or payout operation was performed.

This source candidate does not certify Node 24.15.x completion. Full Node 24.15.x CI, PostgreSQL 17 integration/concurrency rehearsal, and browser/device/Pi Browser acceptance remain outstanding.
