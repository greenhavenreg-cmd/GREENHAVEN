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


## Deployment target correction — 2026-12-10

The current Vercel project/domain mapping was re-read after the source archive was prepared.
Use `docs/DEPLOYMENT-TARGET-MATRIX-2026-12-10.md` as the current target map. Older deployment
identifiers and hostnames in historical audit records are retained as historical evidence and
must not be treated as current targets. This documentation correction does not change runtime
code, credentials, databases, GitHub, Vercel settings, or deployment state.


## Repackaging verification — 2026-12-10

The source package was independently unpacked and checked before this updated archive was produced:

- Original ZIP integrity, unique paths and safe path structure: PASS.
- Package/lockfile version parity (`0.338.269`): PASS.
- Canonical migration source count: 274.
- No credential-bearing `.env` files or local build artifacts: PASS.
- Repository secret-pattern scan: zero potential secret values.
- Documentation hygiene: PASS.
- RUN673 test deployment-marker isolation: PASS.
- RUN449 environment template: 6/6 PASS.
- RUN657 payout execution defaults: 7/7 PASS.
- RUN512 Testnet profile parity: 45/45 PASS.
- Vercel build hygiene: 17/17 PASS.

Full build certification remains blocked because the available runtime is Node 22.16.0 rather
than the required Node 24.15.x. No dependency installation, full typecheck, lint, fresh npm audit
or Next.js production build was completed. The updated archive therefore remains a source
candidate, not a certified deployment artifact.
