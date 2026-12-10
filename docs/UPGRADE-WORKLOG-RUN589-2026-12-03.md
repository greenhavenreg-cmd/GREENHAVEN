# RUN589 upgrade worklog — 2026-12-03

## Scope

Close Phase 3 implementation sequence and start Phase 4 financial authority discovery using RUN588 as the source baseline. Package version remains `0.338.224`; RUN547 remains the accepted archive.

## Implementation

1. Added canonical identity subscription to `WalletReadProvider`.
2. On account change, invalidate request generation, abort the active request, clear the previous wallet snapshot and refresh only for a verified authenticated identity.
3. Bind each wallet request to its initiating canonical user and reject late responses after identity changes.
4. Reject server wallet snapshots whose `userId` does not match the requesting canonical identity.
5. Added RUN589 17-assertion source-contract gate and registered it in static verification and prebuild checks without changing the existing RUN549 leading check.
6. Added Phase 3 implementation closeout and Phase 4 financial authority discovery documents.
7. Updated current build context, source-of-truth index and documentation hygiene allowlist.

## Verification

- `npm run audit:run589`: PASS; RUN589 17/17, wallet account fence 6/6, profile identity 16/16, onboarding production 110/110, session rotation CAS 12/12, runtime session rotation 7 assertions.
- `npm run verify:static`: see final result in the delivery record; source-only suite includes legacy release contract fixtures and migration inventory checks.
- `npm run verify:static`: PASS (complete ordered source/static suite). JSX safety: PASS (1,224 files). Documentation hygiene: PASS.
- `npm run prebuild:checks`: stopped at `ERR_MODULE_NOT_FOUND` for the `typescript` package because `node_modules` is absent; an earlier prebuild sub-check passed. This is an environment/dependency limitation, not a passing prebuild.
- Supported Node 24 production build, dependency-backed typecheck/lint, browser/device, true two-account end-to-end, screen-reader and performance acceptance remain required. Environment is Node 22.16.0 and dependencies are not installed.

## Safety / release

No production database write, schema migration, payment/withdrawal/transfer mutation, Pi provider call, secret rotation, scheduler activation, GitHub push or Vercel deployment was performed. This is a review candidate only; no source-only check is production certification.
