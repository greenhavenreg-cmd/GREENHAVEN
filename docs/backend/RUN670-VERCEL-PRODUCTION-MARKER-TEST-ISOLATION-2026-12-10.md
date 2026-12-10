> **Superseded database-state note (2026-12-10):** This RUN670 report predates the live Mainnet migration work. Its statement that Mainnet had 0 migrations / 0 tables is no longer current. RUN673 records 124 live migration-history rows, 102 public tables with RLS, 287 public functions, 0 storage buckets, 199 source migrations still unapplied, and 36 overwrite-risk migrations. See `RUN673-MAINNET-LIVE-RECONCILIATION-2026-12-10.md`.

# RUN670 — Vercel production-marker isolation for RUN441 regression

Date: 2026-12-10
Package baseline: 0.338.269 (RUN669)
Scope: test-harness correction only.

## Finding

The RUN441 identity runtime regression removes database credentials so it can exercise the isolated in-memory test adapter. It previously left `VERCEL_ENV` and `GHC_ENV` inherited from the deployment process. When either marker identifies Production, `readGhcServerEnv()` correctly treats the process as production and the session store refuses the in-memory adapter with `SESSION_DURABILITY_UNAVAILABLE`.

This was reproduced with both markers set to `production`. The unmodified test failed at its first `createSession()` call. With the deployment markers absent, all 34 assertions passed.

## Change

`scripts/test-run441-identity-boundaries.mjs` now deletes `VERCEL_ENV` and `GHC_ENV` immediately after setting `NODE_ENV=test`, with a comment documenting that the test is intentionally isolated from deployment markers.

No production authentication, session-store, environment-resolution, database durability, wallet, ledger, payout, or authorization code was changed. Production remains fail-closed when durable database credentials are unavailable.

## Verification performed

- RUN441 static identity boundary contract: 21/21 passed.
- RUN441 runtime identity boundary regression: 34 assertions passed while the parent process was launched with `VERCEL_ENV=production` and `GHC_ENV=production`; the test clears only its own process environment.
- RUN667 backend review contract: 9/9 passed.
- RUN668 social outbox RPC binding: 5/5 passed.
- RUN669 social outbox result narrowing: 4/4 passed.
- RUN657 payout execution defaults: 7/7 passed; runtime contract passed.
- RUN661 stale-hold boundary: 10/10 passed.
- RUN665 report-intake fail-closed contract: 6/6 passed.

## Remaining release blockers (unchanged)

This patch does not certify the candidate for Mainnet or live money movement. The source package's `MAINNET-CANDIDATE-README.md` records:
- the current Mainnet Supabase project has 0 migrations / 0 tables;
- full Node 24.15+ typecheck and production build are outstanding;
- fresh `npm audit` and critical/high dependency remediation are outstanding;
- operator provisioning, Pi wallet approvals, provider-verified Testnet payout evidence, and dual-control approval remain outstanding.

The available local runtime for this review was Node 22.16.0, while `package.json` requires Node `^24.15.0`. Dependencies are not included in the ZIP, so full CI, typecheck, lint, static suite, and Next.js production build were not run here. The patch must still pass the repository's full 626-check prebuild gate and the Node 24.15.0 CI workflow before deployment.

## Deployment position

Do not promote this candidate to Vercel Production or enable Mainnet money paths based solely on this test fix. After full CI passes, confirm the Vercel Production Branch is `main`, verify Production environment variables against the approved Mainnet checklist, and verify the resulting deployment is explicitly Production before release.
