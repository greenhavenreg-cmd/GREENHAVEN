# RUN695 implementation worklog — 0.338.275

Date: 2026-12-12. Base: RUN693 / `0.338.274` at commit `7b95924c14045b983a44a9295a8decb754d26061`.

## Completed in this candidate

- Reconciled PR #9's four-flag A2U request gate as Testnet-only. The four explicit Testnet flags remain in `config/testnet.env.example`; `PI_A2U_TESTNET_ONLY` was removed from both Mainnet templates.
- Preserved RUN683's Mainnet isolation contract. Canonical and release Mainnet templates are byte-identical and all Mainnet A2U, payout-request, payout-execution, auto-execution and adapter approvals remain explicitly disabled.
- Updated RUN684 and RUN694 static contracts to enforce the same environment split.
- Added RUN695 route-level behavior tests for withdrawable GET, wallet-authorization GET/POST/DELETE, identity GET, and stale-hold cron GET/POST. The tests assert real route responses and count calls to rate-limit, ledger, wallet-authorization, consent, grant/revoke, privileged database, payout orchestration and fetch boundaries; forbidden calls remain zero.
- Wired the route regression into `verify:static` and `prebuild:checks`.
- Recorded migration work for Plan 4 without applying or repairing any migration.

## Verification status

Targeted source checks passed: RUN683 16/16, RUN684 28/28, RUN694 16/16, RUN694 runtime 6 assertions, RUN695 route behavior, dependency lock integrity, and source-level security-definer ACL audit (614 declarations). Mainnet template SHA-256 is identical across both files.

`npm run verify:static` was attempted under Node 22.16.0. The first attempts exposed and led to correction of current-candidate metadata and documentation-hygiene registration. A later attempt progressed through numerous suites with no failing assertions in its captured output but exceeded the 300-second execution window during Phase 16; the full static chain remains incomplete.

Node 24.15.0 is required by the repository and is not installed in the available execution environment. npm registry DNS resolution is unavailable and there is no local npm cache. Therefore clean `npm ci`, full Node 24.15.0 prebuild, dependency-backed typecheck, ESLint, fresh online npm audit and Next.js production build remain unverified. Do not call this candidate fully verified or release-ready until exact Node 24.15.0 CI passes.

## Plan 4 migration hold

- PR #7 / RUN679 Mainnet policy-index cleanup migration `20261211215020_run679_mainnet_policy_index_cleanup.sql`: absent from this candidate overlay; PR claim of Mainnet application is unverified pending live history inspection.
- RUN684 Mainnet-only atomic Pi marketplace migration `20261211220000_run684_mainnet_atomic_pi_marketplace.sql`: held for disposable PostgreSQL 17 rehearsal; excluded from Testnet apply order.
- Reconcile 277 source migration files against 126 observed Mainnet history rows (124 unmatched in the RUN684 plan); classify and checksum independently per environment, never replay applied migrations, and require separate approvals.

No migration application, database mutation, migration-history edit, deployment, promotion, payout, or wallet operation was performed.

## Scope

This is a source candidate and does not alter wallet-upgrades or financial authorization. Existing financial authorization and execution controls, including the `createPiEarningsPayoutRequest` path, remain guarded by the independent Testnet-only network/sandbox/request/execution checks and do not gain a Mainnet approval path. No payout or wallet operation was performed. This candidate does not certify Node 24; the PostgreSQL 17 migration rehearsal remains a Plan 4 prerequisite.
