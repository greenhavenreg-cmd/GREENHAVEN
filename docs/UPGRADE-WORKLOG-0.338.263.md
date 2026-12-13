# RUN651 — Cross-service workflow integrity across the eleven active modules

**Version:** `0.338.263`  
**Base:** RUN650 (`0.338.262`)  
**Status:** Source-only integration candidate; no database migration or remote deployment.

## Scope

RUN651 adds a shared workflow contract for the eleven active service modules defined by the active-module register:

1. Community
2. GH Chat
3. Connections
4. Matches
5. Marketplace
6. Orders
7. Wallet
8. GHC
9. Pi Payments
10. Rewards
11. Membership

## Implemented

- Added `lib/active-upgrades/workflow-integrity.ts` as a shared, framework-neutral contract exported by all eleven feature entrypoints.
- Added explicit action allowlists for each module. Unknown modules and unrecognized actions are rejected by the shared contract.
- Added bounded, control-character-safe workflow resource and correlation identifiers.
- Added strict decimal-string normalization for monetary boundary values. The helper does not coerce JavaScript floating-point values, accept exponent notation, or convert between assets.
- Added explicit GHC/PI asset normalization and same-asset grouping checks. Mixed GHC/PI operations are rejected rather than implicitly combined.
- Added retry policy requiring a stable idempotency key, retryable transport state and a bounded attempt count. Completed, rejected, ambiguous and other non-retryable states are not blindly retried.
- Added synchronization-state resolution in which server-confirmed evidence wins; ambiguous/rejected evidence requires attention; offline and unknown states never display as successful.
- Added validated cross-module handoff contracts requiring supported source and destination actions, bounded actor/resource references, distinct actors and stable idempotency keys. These checks are workflow guards only, not authorization.
- Wired shared asset, correlation-key and order-reference validation into the marketplace checkout-recovery API. The database RPC remains authoritative for order ownership, currency consistency and persisted group creation.
- Added runtime coverage for the eleven modules, action allowlists, identity/reference bounds, financial asset separation, decimal validation, retry behavior, evidence precedence and handoff rejection cases.

## Preserved authority boundaries

- These shared helpers do not grant access, perform financial mutations, create ledger entries, authorize payments, or replace server-side ownership/membership checks.
- All module writes remain behind existing authenticated API and database/RPC authorities.
- GHC and PI remain separate assets; no exchange, pooled payment or combined balance was introduced.
- Existing marketplace order, inventory, offer, return, proceeds, commission, payout and refund controls remain unchanged.
- Existing Pi Testnet-only restrictions remain unchanged; no Mainnet or payout execution flag was enabled.
- No migration was added or applied.

## Validation

- RUN651 cross-service runtime test: 52/52.
- RUN651 static integration contract: 20/20.
- RUN640 messaging preferences: 14/14.
- RUN641 messaging lifecycle: 30/30.
- RUN642 Community/social integrity: 35/35.
- RUN643 Community RSVP: 13/13.
- RUN644 Community governance: 30/30.
- RUN645 economic integrity: 21/21.
- RUN646 economic overview: 29/29.
- RUN647 economic operations: 22/22.
- RUN648 marketplace relationships: 39/39.
- RUN649 marketplace reviews: 38/38.
- RUN650 marketplace negotiation/protection: 67/67.
- RUN598 matching transactional outbox: 12/12; RUN428 social connections: 20/20.
- RUN523 Pi payment scope: 7/7.
- RUN558 Rewards hardening: 73/73.
- RUN396 Wallet/payout/membership/rewards: 17/17; RUN590 wallet reconciliation: 22/22 plus 6/6 runtime invariants.
- RUN560 membership entitlement hardening: 120/120 plus 30 runtime invariants; RUN561 membership benefits: 130/130 plus policy runtime checks.
- RUN575 shared search/filter behavior: 24/24; RUN549 Feed/community hardening: 12/12; RUN622 social reliability/accessibility: 12/12.

The old Run #282 fixture checker cannot run because its JSON fixture has intentionally been replaced with a historical notice; the canonical 11-module register is retained in the archived Run #283 upgrade register. Node 22.16.0 is below the project runtime requirement (Node 24.15.x), and dependencies are not installed, so the complete typecheck, lint and production build remain unverified. No live PostgreSQL, Supabase Testnet, multi-account concurrency or browser/Pi Browser E2E was performed.

## Release status

RUN651 is a source-only review candidate, not production-certified. RUN547 (`0.338.200`) remains the accepted user baseline. No Supabase mutation, GitHub push or Vercel deployment was performed. Production remains **NOT APPROVED**.
