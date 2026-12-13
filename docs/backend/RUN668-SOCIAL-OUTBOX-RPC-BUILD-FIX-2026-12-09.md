# RUN668 — Social Outbox RPC Build Fix

Date: 2026-12-09  
Source baseline: `GREENHAVEN-0_338_269-RUN667-COMPREHENSIVE-BACKEND-REVIEW-2026-12-09.zip`  
Package version: `0.338.269`

## Build failure

The production build compiled its webpack bundle, then TypeScript failed in `lib/server/outbox/social-domain-events.ts` because `supabaseRpc` was referenced by the `connection.request.*` handler without being imported.

## Change

- Imported `supabaseRpc` from the canonical server-only REST client module, `@/lib/server/supabase/rest-client`.
- Kept the existing `gh_connection_notification_create` RPC, its 15-second timeout, and its fail-closed error handling unchanged.
- Added `scripts/check-run668-social-outbox-rpc-binding.mjs` to assert the canonical import, RPC target, finite timeout, and failure handling.
- Registered the regression check in `prebuild:checks`, `pretypecheck`, and `verify:static`.

## Validation performed

Passed:
- RUN668 social outbox RPC binding check: 4/4.
- RUN667 backend review regression check: 9/9.
- RUN656 discovery and relationship integrity checks: 36/36.
- RUN654 domain outbox checks: 30/30.
- RUN655 atomic domain outbox checks: 48/48.
- Node syntax check for the new regression script.

## Verification limits

This is a source-level correction and targeted regression validation. A complete Next.js production build, ESLint run, and TypeScript project check were not executed in this environment because the archive has no installed `node_modules`, and the available Node runtime is 22.16.0 while the project requires Node `^24.15.0`. The Vercel build must be rerun under the pinned Node runtime to confirm the original build pipeline proceeds beyond this error and expose any subsequent independent TypeScript errors.

No database was queried or changed. No migration was applied. No GitHub push or Vercel deployment was performed. Testnet payout request, execution, and automatic execution settings remain disabled.
