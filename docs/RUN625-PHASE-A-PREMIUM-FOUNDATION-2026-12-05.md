# Phase A — Premium service entitlement foundation

## Scope delivered
- Introduced a distinct `greenhaven_premium` service catalog with Marketplace Pro and Curation Studio capabilities.
- Added a server-only unified entitlement resolver. It unions active Premium capabilities with the user's existing Free/VIP/VVIP entitlements; it never replaces the membership tier.
- Premium access requires a server-ledger row with a recognized active/trialing state, a verified timestamp, and an unexpired period/trial window. Missing/unavailable ledger data fails closed for Premium while preserving membership benefits.
- Added authenticated `GET /api/premium/access` with private/no-store caching.
- Added a service-role-only, RLS-enabled subscription ledger with provider idempotency constraints.

## Safety and fairness boundaries
- No membership price, tier, expiry, or entitlement mapping was modified.
- Premium expiry cannot downgrade VIP/VVIP or affect Free membership.
- No paid curation weight, vote influence, editorial preference, moderation bypass, verification shortcut, or organic ranking boost is created.
- No Pi checkout, subscription processing, renewals, cancellation workflow, or payment verification is enabled by this change. The ledger accepts access only after a trusted server process records verified evidence. Do not seed it manually to simulate paid access.
- Marketplace listing/order/stock/payment flows remain unchanged.

## Required next implementation before selling Premium
1. Implement and test Pi Subscription v1 checkout against the active Testnet service registration.
2. Verify every subscription/payment with Pi's authoritative API before writing `verified_at` and active status.
3. Add idempotent webhook/polling reconciliation, renewal processing, cancellation, refunds/chargeback handling, and a durable scheduler.
4. Implement and test Marketplace Pro bulk operations and Curation Studio collections/analytics against production-authoritative records.
5. Run Node 24.15 typecheck, lint, full Next build, Supabase migration review and RLS checks before deployment.

## Validation
Run `npm run check:phaseA-premium`. This is a source-level structural check, not proof of payment processing or live database migration.
- Added a private Curation Studio page with collection creation, post saving and removal. Its API checks Premium on every request and enforces collection ownership before item operations.
- Added a Marketplace Pro seller tool that exports the authenticated seller's currently loaded catalogue to CSV only after server-confirmed Premium access. Existing seller/order/stock flows are unchanged.
