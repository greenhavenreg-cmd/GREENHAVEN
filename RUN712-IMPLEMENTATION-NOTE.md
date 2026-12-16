# RUN713 source reconciliation and validation note — 2026-12-13

Status: **LOCALLY RECONCILED CANDIDATE — REMOTE BRANCH NOT UPDATED; NOT APPROVED FOR RELEASE OR DEPLOYMENT**.

This archive is based on the RUN710 revised candidate, reconciled against the recovered `GREENHAVEN-testnet.zip` snapshot corresponding to the restored GitHub `testnet` source. All candidate-only paths and content differences were reviewed locally, and stale source-count and accessibility contracts found during validation were repaired. The GitHub branch itself has not been updated: no remote commit, push, PR, or deployment was performed. Do not apply migrations or deploy this archive as-is.

## Repairs included
- Added `id="main-content"` and `tabIndex={-1}` to the shared legal/support page main landmark so the existing skip link has a destination and keyboard focus can move to it.
- Removed `/portal-setup` from the public E2E route matrix and added an unauthenticated redirect assertion; the route remains protected by the existing public-route policy.
- Enabled reduced-motion emulation in the keyboard/anchor acceptance tests to avoid motion-induced timing noise.
- Changed the long-document anchor test to poll for the target's settled scroll position.
- Updated the RUN663 static contract check to assert portal setup remains protected.

## Validation performed on this candidate
- `node scripts/check-run663-experience-quality.mjs`: 19/19 PASS.
- `node --experimental-strip-types scripts/test-public-route-policy.mjs`: 12/12 PASS (Node 22 compatibility flag used locally; project CI expects Node 24.15.0).
- `npm run verify:static` progressed through the static suite and stopped at `scripts/check-frontend-button-semantics.mjs` because `typescript` is absent from `node_modules`; dependency installation is unavailable in this sandbox. Earlier static contracts passed, including the repaired RUN684 28/28, RUN663 19/19, RUN701 membership statistics 10/10, migration inventory 280/280, and RUN700 reconciliation 22/22.
- `node scripts/run-prebuild-checks.mjs` is blocked before execution because the available runtime is Node 22.16.0 while the project requires Node `^24.15.0`. The full Playwright suite, typecheck, lint, production build, and authenticated Pi Browser tests remain **unverified** on this reconciled candidate.

## Release blockers unchanged
- Upload/review the reconciled source as a separate branch/PR against recovered GitHub `testnet` commit `c9405c5f29773c8a78a0e8c10664e8df31cfabd8`; the live branch remains unchanged.
- Required Testnet provider credentials and GitHub migration-preflight secrets are blank.
- Migration history provenance and missing original RUN679 SQL are unresolved.
- No disposable PostgreSQL 17/Supabase rehearsal has been performed.
- Authenticated Pi Browser/global acceptance has not been completed.
- Keep Mainnet financial rails disabled and do not promote.
