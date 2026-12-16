# GreenHaven RUN710 — Harmonized Testnet Candidate

Date: 13 December 2026  
Product/package: `GREENHAVEN` / `gh-connect`  
Package version: `0.338.282`  
Repository: `greenhavenreg-cmd/GREENHAVEN`  
Target branch: `testnet`  
Recovery commit observed in conversation: `c9405c5f29773c8a78a0e8c10664e8df31cfabd8`

## Result

This archive is a **harmonized local Testnet candidate**, not a released build and not a Mainnet-approved artifact. It combines the supplied RUN708 full-project archive with the source files from the RUN709 delta. It does not push commits, deploy Vercel, change environment variables, connect to or mutate Supabase, or execute migrations.

## Reconciliation performed

- Used the RUN708 full-project archive as the base so existing project files and application features were retained.
- Applied the RUN709 delta's source changes to the social/community components, migration reconciliation policy and documentation, migration tooling and tests, migration review CSV/apply order, and the local-only source/documentation paths.
- Retained the RUN709 reconciliation report as historical evidence; added this RUN710 report rather than overwriting the prior report.
- Regenerated migration inventory artifacts from canonical migration source using `scripts/generate-migration-inventory.mjs`.
- Regenerated release-source hashes and the SHA-256 checksum list for this archive.
- Kept package version `0.338.282`; did not make an unverified version bump.

## Validation executed

All following checks passed on the merged candidate under the available Node `v22.16.0` runtime:

- `scripts/check-run696-plans1-4.mjs` — 17/17 (including `--verify-package-hashes`)
- `scripts/check-run700-plan1-4-reconciliation.mjs` — 22/22
- `scripts/test-run700-migration-reconciler.mjs` — 16/16
- `scripts/check-run701-membership-statistics.mjs` — 10/10
- `scripts/check-supabase-migration-layout.mjs` — Testnet 279, Mainnet-only 1; structural check passed
- `scripts/test-supabase-migration-layout.mjs` — 5/5
- `scripts/check-migration-source-manifest.mjs` — 280/280
- `scripts/check-supabase-mainnet-release-gate.mjs` — Mainnet remains source-only, isolated and NOT APPROVED
- `scripts/check-project-truth.mjs` — 11 checks, 0 failures
- `scripts/generate-migration-inventory.mjs --write-diagnostic-inventory` — generated/synchronized inventory, 280 total source migrations

## Additional archive-integrity repair

A final independent run initially found one checksum-list defect: `SHA256SUMS.txt` included a checksum entry for `RELEASE-SOURCE-MANIFEST.json`, which is intentionally excluded from its own manifest to avoid a self-referential hash. Removed that extra entry and reran RUN696 both normally and with `--verify-package-hashes`; both now pass 17/17. The release manifest contains 3,718 files and the checksum list contains the matching 3,718 source-file entries.

## Important verification limits

- The project pins Node `24.15.0`; this environment only has Node `22.16.0`. These targeted checks do not replace full CI, TypeScript, lint, dependency audit and production build under Node 24.15.0.
- This runtime cannot confirm that the uploaded source archive exactly matches the current recovered GitHub branch head. The recovery commit was observed, but byte-for-byte GitHub parity still requires comparing against a fresh archive of the current `testnet` branch.
- Source migration files and aliases do not prove remote database state. No Supabase migration was applied or validated against a live database during this task.
- This is not permission to run `supabase db push`. Review-held, approval-required and proposal migrations remain subject to independent review and target history/schema reconciliation.

## Mainnet promotion gate

**Mainnet status: NOT APPROVED. Do not promote this archive directly to Mainnet.**

Before promotion, require all of the following:
1. Fresh exact-candidate source parity with the recovered GitHub `testnet` head and a reviewed commit/PR.
2. Full CI, typecheck, lint, security/dependency audit and production build under Node `24.15.0`.
3. Successful Testnet deployment and feature acceptance across authentication/identity, feed/community, marketplace, wallet/Pi payments, membership, messaging and admin workflows.
4. Explicitly reconciled Testnet migration history and schema; disposable PostgreSQL replay/concurrency/security checks for every migration being considered.
5. A separately generated Mainnet release artifact, reviewed Mainnet-only configuration and secrets, independent Mainnet migration plan, backup/restore and rollback rehearsal, and explicit operator approval.
6. Confirmation that payouts, withdrawals, Pi/A2U execution and all financial actions remain fail-closed until their individual production gates pass.

No live database, payment, payout, deployment or Mainnet action was performed by RUN710.
