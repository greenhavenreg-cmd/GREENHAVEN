# GreenHaven Testnet — push preparation report

Date: 2026-12-10
Source baseline: `0.338.269` from `Testnet 9th Dec 2026.zip`
Target: GitHub `testnet` branch → Vercel Preview → Testnet Supabase

## Changes made

- RUN440 and RUN441 runtime tests now clear inherited `VERCEL_ENV` and `GHC_ENV` after selecting `NODE_ENV=test`; production session durability remains fail-closed.
- Added RUN673 regression guard requiring every `NODE_ENV=test` runtime test to clear both deployment markers and checking the production session durability guard remains present.
- Wired RUN673 guard into `prebuild:checks` and `pretypecheck`.
- Replaced the reserved `module` loop identifier in the RUN651 runtime test with `workflowModule`.
- Added a Testnet-specific RUN673 engineering note and indexed/classified it for documentation hygiene.

## Focused verification

- RUN440 runtime under inherited Production markers: 7 assertions PASS.
- RUN441 runtime under inherited Production markers: 34 assertions PASS.
- RUN651 static contract: 20/20 PASS; runtime: 52/52 PASS.
- RUN657 payout defaults: 7/7 PASS; payout request/execution/auto-execution remain disabled.
- RUN449 root environment template: 6/6 PASS.
- RUN512 Testnet profile parity: 45/45 PASS.
- RUN673 deployment-marker guard: PASS.
- Documentation hygiene: PASS.
- Dependency lock integrity: PASS.

## Not certified / push blockers

- Full 613-check prebuild was not run: available Node is 22.16.0; project requires `^24.15.0`.
- Full dependency installation, typecheck, ESLint, Next.js production build and complete static suite were not run. Dependencies are absent and npm registry access failed in this environment.
- `npm audit` could not reach `registry.npmjs.org`; existing source audit findings therefore remain unresolved/unverified.
- Testnet Supabase migration reconciliation, live Vercel Preview environment variables, Pi Developer Portal credentials, Pi Browser and real-device acceptance are not verified by this archive-only preparation.

## Release safety

This archive is a corrected source candidate, **not yet certified push/deploy-ready**. Keep Mainnet isolated. Keep payout requests, payout execution and automatic execution disabled. Do not run migrations as part of this source push.
