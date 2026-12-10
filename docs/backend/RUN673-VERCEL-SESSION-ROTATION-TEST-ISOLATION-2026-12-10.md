# RUN673 — Vercel deployment-marker isolation for Testnet regression tests

Date: 2026-12-10  
Package baseline: 0.338.269  
Track: Testnet Preview (`testnet` branch)  
Scope: test-harness correction and regression guard only. No production or session-store safeguard was weakened.

## Finding

The RUN440 and RUN441 in-memory session regression tests set `NODE_ENV=test` and remove database credentials to exercise their intended memory adapters. When a test process inherits `VERCEL_ENV=production` or `GHC_ENV=production`, the production session store correctly refuses memory-only persistence and returns `SESSION_DURABILITY_UNAVAILABLE`. The tests therefore need to clear deployment markers explicitly; the production guard must remain intact.

## Changes in this Testnet source package

1. `scripts/test-run440-session-rotation.mjs` and `scripts/test-run441-identity-boundaries.mjs` now delete `VERCEL_ENV` and `GHC_ENV` immediately after setting `NODE_ENV=test`.
2. `scripts/check-run673-test-deployment-marker-isolation.mjs` verifies that every runtime test forcing `NODE_ENV=test` clears both deployment markers and that `lib/server/identity/session-store.ts` retains its production durability fail-closed guard.
3. The guard is wired into the prebuild check manifest and `pretypecheck`.
4. The RUN651 runtime test uses `workflowModule` rather than the reserved identifier `module`, avoiding the lint parser failure.

## Verification performed in this preparation

- RUN673 deployment-marker isolation guard: PASS (2 runtime tests scanned; production guard intact).
- RUN651 cross-service workflow static contract: PASS (20/20).
- RUN657 payout execution defaults: PASS (7/7).
- RUN449 Testnet environment template: PASS (6/6).

Full prebuild, full static verification, typecheck, lint and Next.js build remain unverified here. This preparation runtime is Node 22.16.0; the project requires Node `^24.15.0`, and project dependencies are not installed.

## Release position

This patch repairs the identified test-harness and lint regressions only. It does not certify Testnet database migrations, live Pi SDK behavior, Pi Browser acceptance, Vercel environment variables, or end-to-end Testnet deployment. Testnet payout requests, payout execution and automatic execution remain disabled.
