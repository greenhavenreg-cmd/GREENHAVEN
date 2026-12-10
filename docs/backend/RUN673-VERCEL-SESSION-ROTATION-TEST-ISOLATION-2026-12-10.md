# RUN673 — Vercel production-marker isolation for RUN440 regression

Date: 2026-12-10
Package baseline: 0.338.269 (RUN671 Mainnet preparation)
Scope: test-harness correction plus a regression guard. No production code changed.

## Finding

The Vercel Production build failed at prebuild check 74/627,
`scripts/test-run440-session-rotation.mjs`, with `SESSION_DURABILITY_UNAVAILABLE`.
This is the same failure class RUN670 fixed for RUN441: the test sets
`NODE_ENV=test` and removes database credentials to exercise the in-memory
session adapter, but inherits `VERCEL_ENV=production` from the build process.
`createSession()` correctly refuses memory-only sessions in production, so the
test aborted at its first call.

Reproduced locally by running the full prebuild manifest with
`VERCEL_ENV=production GHC_ENV=production`: check 74 was the only failure caused
by deployment markers. Without the markers it passed.

## Change

1. `scripts/test-run440-session-rotation.mjs` now deletes `VERCEL_ENV` and
   `GHC_ENV` immediately after setting `NODE_ENV=test` (same pattern as RUN670).
2. New guard `scripts/check-run673-test-deployment-marker-isolation.mjs`:
   every `scripts/test-*.mjs` that forces `NODE_ENV=test` must clear both
   markers, and `session-store.ts` must keep its production durability
   fail-closed guard. Wired into `prebuild:checks` (now 628 checks),
   `pretypecheck` and `verify:static`.

No session-store, authentication, environment-resolution, wallet, ledger,
payout or authorization code was changed. Production remains fail-closed when
durable database credentials are unavailable.

## Verification

Full 628-check prebuild manifest executed with `VERCEL_ENV=production` and
`GHC_ENV=production` on Node 22.23.5 without installed dependencies:

- 625 PASS, including RUN440 (7 assertions), RUN441 (34 assertions) and RUN673.
- 3 FAIL, all caused by this review environment, not by the markers:
  `check-node-runtime.mjs` (Node 22, project requires ^24.15.0) and
  `check-jsx-duplicate-props.mjs` / `check-frontend-button-semantics.mjs`
  (`typescript` package not installed). These fail identically without the
  markers and are expected to pass on Vercel with Node 24 and installed deps.

Typecheck, lint and `next build` were not run here.

## Release position (unchanged)

RUN671 HOLD stands: Mainnet Supabase is empty, Production env still lacks
Mainnet credentials, and all money-moving switches stay off. This fix only
unblocks the build gate.
