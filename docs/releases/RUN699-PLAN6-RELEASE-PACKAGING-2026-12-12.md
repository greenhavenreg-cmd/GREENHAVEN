# RUN699 — Plan 6 Release Packaging and Handoff

**Candidate:** `gh-connect@0.338.279`  
**Parent:** RUN698 / `0.338.278` (Plan 5 verification candidate)  
**Status:** Packaging controls implemented; final release archive BLOCKED pending closure of Plans 1–5.

## Plan 6 implementation

- Added `config/release-plan-status.json` as the machine-readable release prerequisite register. It records the supplied state of Plans 1–5 and the evidence required for closure.
- Added a shared fail-closed gate (`scripts/lib/run699-release-gate.mjs`) requiring Plans 1, 2, 3, 4 and 5 to each be explicitly `CLOSED`, have non-empty closure evidence, and have no remaining blockers.
- Added a gate checker and fourteen regression cases covering the current blocked state, valid closed state, missing evidence, residual blockers, altered prerequisite order, missing plan records, and prohibited Mainnet approval, migration, deployment, push or merge claims.
- Added `npm run package:release`. The packager refuses to create an archive unless the release gate opens. When authorized by evidence closure, it builds a clean staging tree, excludes local secrets, environment files (except `.env.example`), Vercel/Git metadata, dependencies, caches and previous archives, writes a sorted per-file SHA-256 manifest and checksum list, creates a ZIP, and writes an archive SHA-256 sidecar.
- Added the release-gate checker and regression suite to `verify:static` and `prebuild:checks`. The normal verification suite confirms that packaging remains correctly held; it does not require the plans to be closed merely to run source tests.
- Synchronized package version, lockfile, app release version, release parity and Mainnet release contract to `0.338.279` / RUN699.

## Current prerequisite register

| Plan | Recorded status | Required before final packaging |
|---|---|---|
| 1 — title/scope not present in supplied excerpt | UNDEFINED | Obtain the actual Plan 1 definition and acceptance criteria; do not infer them |
| 2 — existing patch integration (title not supplied) | PATCH_EXISTS_UNAPPLIED | Controlled integration and verification of the existing patch |
| 3 — Environment and financial isolation | PATCH_MISSING | Reconstruct the missing isolation patch and verify each environment independently |
| 4 — Migration and database compatibility | NOT_CLEARED | Independently reconcile Mainnet migration history and schema |
| 5 — Full verification | IN_PROGRESS | Exact-candidate CI and remaining release acceptance evidence |
| 6 — Release packaging | IMPLEMENTATION_IN_PROGRESS | Final ZIP and handoff only after Plans 1–5 close |

## Validation performed

- RUN699 gate regression: 14/14 expected behaviours passed.
- Current-state gate check: correctly reports BLOCKED because Plans 1–5 are not closed.
- Packager negative-path test: exited with the expected blocked status before creating `release-artifacts` while prerequisites remain open.
- Packager success-path fixture: a disposable copy with synthetic closure evidence created a valid ZIP; ZIP integrity, archive SHA-256 sidecar, retention of `.env.example`, and exclusion of environment secrets, `.vercel` and `node_modules` were verified. The fixture archive was deleted and is not a project release artifact.
- Existing RUN698 Plan 5 report remains the evidence record for Plan 5; it is not upgraded to closed by this packaging implementation.

## Explicit non-actions and safety boundaries

- No final release ZIP or archive checksum is issued in RUN699 because Plan 5 and earlier plans remain open.
- No database migrations, Vercel environment changes, deployments, wallet/payout operations, GitHub pushes or merges were performed.
- Mainnet remains `NOT_APPROVED`; Mainnet payout and wallet execution remain disabled.
- The historical RUN697 manifest/checksum files are retained as historical evidence and are not represented as hashes for the RUN699 candidate. The final source manifest and archive hashes are generated only by the gated Plan 6 packager after all prerequisites close.

## Handoff disposition

RUN699 implements the controlled release-packaging mechanism, not a releasable archive. Resume by closing Plans 1–5 and attaching verifiable evidence to `config/release-plan-status.json`; then run the full exact-candidate verification, execute `npm run package:release`, verify the archive sidecar and inspect the ZIP contents before user-controlled GitHub Desktop handoff.
