# GREENHAVEN upgrade worklog — 0.338.279 / RUN699

- Parent: RUN698 / 0.338.278.
- Scope: Plan 6 release packaging and controlled handoff.
- Added machine-readable prerequisite status for Plans 1–6, preserving the supplied numbering: Plan 1 is undefined in the excerpt; Plan 2 has an unapplied patch; Plan 3 is environment/financial isolation; Plan 4 is migration/database compatibility; Plan 5 is full verification; Plan 6 is release packaging.
- Added fail-closed release gate requiring Plans 1–5 CLOSED, with evidence and no blockers.
- Added fourteen release-gate regression cases and registered them in static verification and prebuild checks.
- Added gated ZIP packager with clean staging, secret/environment exclusion, sorted source manifest, per-file SHA-256 checksums and archive checksum sidecar.
- Final archive intentionally not created: Plans 1–5 remain open. The packager success path was tested only in a disposable fixture with synthetic closure evidence; that fixture archive was deleted.
- Plan 5 exact-candidate Node 24.15.0 CI and remaining acceptance evidence remain outstanding.
- No migrations, live environment changes, deployments, financial actions, GitHub pushes or merges.
- Mainnet remains NOT APPROVED.

## Scope

- This is a source candidate, not a production release. It carries forward the wallet-upgrades scope, financial authorization and execution controls, and the guarded `createPiEarningsPayoutRequest` flow without changing financial execution policy.
- It does not certify Node 24 because this local workspace uses Node 22.16.0; exact Node 24.15.0 CI remains required.
- PostgreSQL 17 disposable integration and migration rehearsals remain outstanding; no live database state is inferred from source checks.
