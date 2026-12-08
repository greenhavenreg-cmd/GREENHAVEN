# RUN652 — Cross-module marketplace and relationship notification wiring

**Version:** `0.338.264`  
**Base:** RUN651 (`0.338.263`)  
**Status:** Source-only candidate; no database migration or remote deployment.

## Scope

RUN652 closes a practical interaction gap between Marketplace, Orders, Buyer Protection, Connections and the shared Notifications service. Durable domain mutations now await their informational notification attempt and return a delivery outcome separately from the canonical mutation result.

## Implemented

- Added `lib/server/social/marketplace-workflow-notifications.ts`, a server-only notification bridge with fixed copy, bounded recipient/actor/resource identifiers, stable per-recipient idempotency keys and explicit delivery outcomes.
- Marketplace offer creation notifies the seller using seller identity from the canonical offer RPC response.
- Seller offer accept/reject/counter and buyer counter-accept/withdraw transitions notify the other party using identities returned by the canonical offer row. Idempotent replays do not create duplicate notifications.
- Standard and accepted-negotiated-offer order creation notify the seller using the canonical order's seller identity. Replayed order creation does not re-notify.
- Buyer protection case creation notifies the seller; seller approval/rejection notifies the buyer. Case identities are read from the canonical return-case RPC response.
- Connection request and acceptance APIs now await the notification attempt rather than fire-and-forget. Their responses expose `delivered` or `unavailable` separately; a notification outage does not pretend the already-committed relationship mutation was rolled back.
- Added static wiring checks to `pretypecheck` and `verify:static`.

## Authority and safety

- Notification delivery is informational only. It does not authorize or settle payment, alter order state, release/reserve inventory, issue refunds, credit GHC, move Pi, change membership or modify relationship permissions.
- Recipients and actors are derived from authenticated identity and canonical server RPC rows, never from client-supplied recipient IDs.
- Stable dedupe keys protect retries. Idempotent domain replays safely re-attempt notification creation with the same dedupe key, allowing recovery after a notification RPC outage without creating duplicate notifications.
- Notification failure is reported independently; it does not reverse a successful canonical database mutation. The response does not claim the notification was delivered when the notification RPC is unavailable.
- Existing GHC/PI separation, Pi Testnet-only settings, payout execution restrictions and refund authority are unchanged.

## Validation

- RUN652 notification bridge static checks: 17/17.
- RUN651 cross-service static checks: 20/20; runtime checks: 52/52.
- RUN650 marketplace negotiation/protection checks: 67/67.
- RUN649 marketplace reviews checks: 38/38.
- TypeScript transpile syntax diagnostics: 0 errors across 9 modified TypeScript files.
- Existing RUN651 cross-service static/runtime checks and broader inherited checks remain in the source tree; only directly relevant checks are executed for this source batch unless separately reported.
- Full Node 24.15.x dependency-backed typecheck/lint/build, PostgreSQL migration/concurrency, Supabase Testnet and browser/Pi Browser E2E remain outstanding.

## Release status

RUN652 is a source-only review candidate, not production-certified. RUN547 (`0.338.200`) remains the accepted baseline. No migration was added or applied, no Supabase mutation was performed, and no GitHub push or Vercel deployment was made.
