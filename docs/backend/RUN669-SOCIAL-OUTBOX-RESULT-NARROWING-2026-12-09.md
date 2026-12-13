# RUN669 — Social Outbox RPC Result Narrowing Fix

Date: 2026-12-09  
Source baseline: `GREENHAVEN-0_338_269-RUN668-SOCIAL-OUTBOX-RPC-BUILD-FIX-2026-12-09.zip`  
Package version: `0.338.269`

## Build failure

The Vercel build now passed webpack compilation and reported a TypeScript error at `lib/server/outbox/social-domain-events.ts:118`: `RestResult<unknown>` is a discriminated union, and its failure variant has no `data` property. The handler attempted to read `result.data` before narrowing the result with `result.ok`.

## Correction

- Added an explicit `if (!result.ok)` failure branch before accessing `result.data`.
- Preserved the fail-closed `CONNECTION_NOTIFICATION_UNAVAILABLE` error for transport, configuration, and RPC failures.
- Kept malformed or negative RPC payloads fail-closed.
- Preserved the canonical `gh_connection_notification_create` RPC and 15-second timeout.
- Added `scripts/check-run669-social-outbox-result-narrowing.mjs` to verify guard ordering, safe success-only data access, payload rejection, and timeout retention.
- Registered the RUN669 check in `prebuild:checks`, `pretypecheck`, and `verify:static`.

## Validation

Passed targeted checks:

- RUN669 social outbox result narrowing: 4/4.
- RUN668 social outbox RPC binding: 5/5.
- RUN667 backend review contract: 9/9.
- RUN654 domain outbox dispatch: 30/30.
- RUN655 atomic domain outbox producers: 48/48.
- RUN656 discovery and relationship integrity: 36/36.
- Documentation hygiene: PASS.
- RUN669 regression script syntax check: PASS.
- RUN669 registration in `prebuild:checks`, `pretypecheck`, and `verify:static`: PASS.

## Verification limits

This is a source-level TypeScript correction. A full TypeScript project check and production build have not been certified in this environment because the archive has no installed dependencies and the available Node runtime is 22.16.0, while the project pins Node `^24.15.0`. Rerun the Vercel build under Node 24.15.0 to confirm this error is resolved and identify any further independent type errors.

No database was queried or changed. No migration was applied. No GitHub push or Vercel deployment was performed. Testnet payout requests, payout execution, and automatic execution remain disabled.
