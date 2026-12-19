# GreenHaven deployment and branch reconciliation — 18 December 2026

This package is based on `GREENHAVEN-HOLISTIC-DUAL-ENV-PROJECT.zip`. It repairs the source-side deployment blockers, reconciles the active dual-environment source inventory, and records the full 28-branch / three-project audit. See `../docs/BRANCH-RECONCILIATION-2026-12-18.md` for branch-by-branch dispositions and remaining release gates.

## What was found

- GitHub Actions on `main` failed at dependency-lock integrity because `package.json` contained unresolved Git conflict markers and could not be parsed.
- The `main` branch contained unresolved conflict markers in 27 active source/configuration files, including the Mainnet release contract, migration manifests, migration gates, and the premium membership screen. The four additional grep matches under `.reconciliation/variants/*/VERIFIED_MANIFEST.txt` are archival separator lines, not active merge conflicts.
- All three linked Vercel projects (`greenhaven`, `greenhaven-testnet`, and `greenhaven-rfim`) now show an ERROR deployment from the malformed `main` head. The latest successful Testnet Preview is older than the current Testnet head.
- The Testnet Vercel project uses an ignore-build rule that only builds the `testnet` branch. Its failed deployment was sourced from `main`; after `package.json` is repaired, non-Testnet branch builds should be ignored by that rule.
- The canonical root `vercel.json` contains the Testnet-only deployment preflight. Mainnet must use the separate `mainnet-vercel.json` overlay in this folder so a Mainnet Production build does not run the Testnet-only preflight.
- The migration-layout helper and RUN700 inventory gate had stale expected counts. The current source bundle contains 288 Testnet / 11 Mainnet-only migration files (299 combined source rows); both inventory projections are now checked against the current policy.
- The RUN683 Mainnet-isolation check incorrectly looked for a Testnet-only profile migration inside the Mainnet review overlay, while the Mainnet release gate correctly requires Testnet-only migrations to be absent from that overlay. The check now verifies the source inventory and Testnet-only policy classification, then confirms the migration is absent from the Mainnet overlay.

## Changes in this package

1. The root `package.json` is the clean 0.338.285 manifest and matches the lockfile version. It replaces the malformed file on `main`.
2. The latest source files in the archive resolve the active merge-conflict markers found on `main`.
3. `scripts/lib/supabase-migration-layout.mjs` now expects the actual 288 Testnet and 11 isolated Mainnet-only migration files.
4. `scripts/check-run683-mainnet-isolation.mjs` now checks the Testnet-only profile migration in the Testnet source inventory and confirms it is excluded from the Mainnet review overlay.
5. `mainnet-vercel.json` is the Mainnet-safe Vercel config: same security headers and cron settings, but without the Testnet-only preflight command.
6. `testnet-vercel.json` preserves the canonical Testnet preflight.
7. `scripts/check-run700-plan1-4-reconciliation.mjs` now validates the exact 299-row source manifest and 287-row Mainnet review projection without stale count assumptions.
8. `scripts/check-repository-consistency.mjs` excludes historical `.reconciliation` variants from the active import graph.
9. A merge-conflict marker scanner and regression test run before static/prebuild verification and before CI dependency-lock parsing.
10. `scripts/check-run696-plans1-4.mjs` now validates checksum inventory path coverage without treating the historical Plan 4 checksum count as the final archive manifest; exact hash binding remains deferred to Plan 6.
11. `docs/BRANCH-RECONCILIATION-2026-12-18.md` records all 28 branches, Vercel projects, branch divergence, and the safe disposition for each topic branch.

## GitHub Desktop workflow

### Testnet branch

1. Back up your current local repository folder.
2. In GitHub Desktop, check out `testnet`.
3. Extract the project archive into the repository folder, replacing project files while preserving the `.git` folder and any private local environment files.
4. Keep the root `vercel.json` (or copy `DEPLOYMENT-REPAIR/testnet-vercel.json` over it).
5. Review the changed-file list. Do not stage `.env.local`, other secret files, `.vercel`, `node_modules`, or `.next`.
6. Commit and push normally; do not force-push.

### Mainnet branch

1. Only after Testnet acceptance, check out `main` in GitHub Desktop.
2. Apply the same clean project source from the archive so the unresolved merge-conflict files are replaced by the reconciled source.
3. Copy `DEPLOYMENT-REPAIR/mainnet-vercel.json` to the repository root as `vercel.json` before committing to `main`.
4. Review the diff carefully, then commit and push normally; do not force-push.

A push to `main` can trigger the `greenhaven` Vercel Production deployment. The project currently has Production domains attached and password protection is disabled, so do not push to `main` unless you are ready for the Production build attempt.

## Verification and limits

- Current Testnet GitHub Actions run passed the static, typecheck/lint/build jobs on the exact pinned Node.js 24.15.0 runtime.
- The same Testnet branch source was independently installed and built in an isolated Vercel sandbox on Node.js 24.24.0: dependency install, full static suite, TypeScript, ESLint, and Next.js production build passed. This is corroborating evidence, not an exact Node 24.15.0 replay of this full local archive.
- On this exact local archive, the Mainnet migration release gate, RUN683 Mainnet-isolation gate, migration-layout check, migration-layout regression (5/5), RUN684 Mainnet boundary check (28/28), and dependency-lock integrity check passed after the repairs.
- On the exact archive, the RUN700 plan reconciliation was updated and now passes 27/27; the merge-conflict scanner regression passes 4 assertions; repository consistency passes 6/6 with zero unresolved active imports. The full static suite proceeds through many source checks but cannot complete in this container because Node.js 22.16.0 is below the required 24.15.0 and dependency installation timed out; the suite stopped when `typescript` was unavailable. Exact-candidate static/typecheck/lint/build verification under Node.js 24.15.0 is still required. RUN696 now passes 17/17; RUN698 CI contract/regression passes 16/16 and 14/14; RUN700 passes 27/27; RUN699 correctly keeps Plan 6 blocked until Plans 1, 3, 4 and 5 close. Plan 6 must regenerate final release hashes.
- The current Mainnet GitHub Actions run fails before installation because of merge-conflicted `package.json`; the merge-conflict guard is added locally to prevent recurrence. No Mainnet build acceptance is claimed by this repair note.
- Mainnet release/migration approval remains separate from build repair. The release contract still records 127 unmatched live migration-history rows and holds the RUN684 migration for rehearsal/review. Do not apply SQL migrations or enable money movement as part of this GitHub source repair.
- No GitHub commit/push, branch deletion, Vercel setting change, deployment, or Supabase migration was performed while preparing this package.

For the full branch inventory and exact current deployment state, see `../docs/BRANCH-RECONCILIATION-2026-12-18.md`.
