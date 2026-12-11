# RUN678 — Vercel prebuild repair (11 December 2026)

## Scope

Correct the RUN440 session-rotation regression test so that Vercel Production deployment markers do not cause a non-production in-memory test to execute under production durability rules. Keep the production session-store guard unchanged.

## Changes

- Clear inherited `VERCEL_ENV`, `GHC_ENV`, and privileged database environment variables before importing the session store in the RUN440 test.
- Dynamically import the session store only after test-environment isolation is established.
- Add a regression assertion that a genuine production-mode session issuance still fails closed without a privileged durable database.
- Extend the RUN440 static contract to assert both environment isolation and production durability coverage.
- Regenerate the four derived migration inventory documents from the 276 canonical SQL migration files. The generator reports all four synchronized; no SQL migration or remote migration history was changed.

## Vercel log findings

- Earlier 628-check build: `check-project-truth.mjs` reported drift in `docs/MIGRATION_CHECKLIST.md`, `VERIFIED_MANIFEST.txt`, `MIGRATION-SOURCE-MANIFEST.csv`, and `supabase/TESTNET_APPLY_ORDER.md`.
- Current Mainnet `main` commit `7155fc302e5d80a04fef137b34c48dcc6a286972` contains 276 SQL migration files and the four generated inventory files match the canonical generator output. The latest 630-check Production build passed the project-truth portion and failed at prebuild check 74 on `SESSION_DURABILITY_UNAVAILABLE`.
- `SENSITIVE_OPERATION_REJECTED_STEP_UP` in the preceding RUN441 output is an expected negative authorization assertion; RUN441 completed successfully (34 assertions).
- Node.js on the latest Vercel build was 24.24.0. The failure was inherited deployment environment state in the test, not an unsupported Node runtime.

## Validation

- `node scripts/generate-migration-inventory.mjs --check`: 276 migrations; all four generated files synchronized.
- `node scripts/check-project-truth.mjs`: 11/11 passed.
- `node scripts/check-run440-session-rotation-cas.mjs`: 14/14 passed.
- RUN440 runtime test: 8 assertions passed locally on Node 22.16.0, including a rerun with inherited `VERCEL_ENV=production`, `GHC_ENV=production`, and `NODE_ENV=production` set before invocation.
- RUN677 user-experience contract: 39/39 passed.
- Prebuild manifest: 630 checks discovered; dry-run only.
- Full 630-check Node 24 prebuild, Next.js build, typecheck, lint, and Pi Browser acceptance remain pending the Vercel Preview result and subsequent device acceptance.

## Safety boundary

No changes to `session-store.ts`, authentication policy, API behavior, database schema, Supabase migrations, remote migration history, environment variables, wallet/payment/payout controls, or production deployment. No migration was applied. Do not promote to Mainnet until the Vercel Preview build and required acceptance gates pass.
