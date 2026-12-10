# RUN625 — Phase A Marketplace Pro + Curation Studio

Parent: `GREENHAVEN-0_338_236-RUN624-PREBUILD-CHECK-FIX-2026-12-04.zip`.

## Delivered
- Separate GreenHaven Premium service catalog, independent from existing Free/VIP/VVIP membership.
- Unified server-side entitlement resolver unions Premium with existing membership entitlements; it never overwrites tier, membership expiry, or membership status.
- Premium status requires a server-ledger row, a recognized active/trialing status, a verified timestamp, and a live billing/trial window. Missing database/table or invalid evidence fails closed for Premium only.
- Authenticated private `GET /api/premium/access` endpoint.
- Marketplace Pro seller tool integrated into Seller Centre: authenticated server entitlement check gates CSV export of the seller's currently loaded catalogue.
- Curation Studio page at `/curation-studio`: create private collections, save post IDs, list saved posts and remove saved posts.
- Curation APIs re-check Premium on every operation and verify collection ownership before collection-item reads/writes/deletes.
- Additive subscription and collection schema; service-role-only access, RLS enabled, client table privileges revoked, provider idempotency indexes and post foreign key.
- Migration inventory regenerated and the new migration classified `REVIEW_REQUIRED`.

## Existing membership and fairness preserved
- No existing membership tier, membership price, purchase flow, expiry or entitlement catalog was changed.
- Premium expiry does not downgrade or revoke VIP/VVIP membership.
- Curation Studio is an organisational tool only. It does not increase vote weight, GHPV, rewards, organic reach, ranking, moderation privileges or editorial authority.
- Marketplace listing fees, orders, payments, inventory reservation, seller payout and checkout flows were not changed.

## Not yet enabled / important gates
- Pi Subscription v1 checkout, subscription creation, authoritative provider verification, renewals, cancellation, refunds, webhook/polling reconciliation and durable scheduler are not implemented by this Phase A package.
- Therefore no live user can obtain Premium merely by client-side actions; the Premium ledger remains inactive until a trusted server-side verified subscription writer is built and operated.
- Marketplace Pro CSV export uses currently loaded seller listings, not a full unbounded server export. It does not yet provide bulk listing edits/import, inventory mutation or advanced sales forecasting.
- Curation Studio currently supports private saved collections and post references. Advanced curation analytics, duplicate detection, curator collaboration, submission workflows and editorial tooling remain follow-on work.
- The new migration has not been applied to Supabase. It is `REVIEW_REQUIRED`; do not apply with `db push` or run it against the connected project before schema/history reconciliation, disposable PostgreSQL rehearsal and explicit approval.

## Verification
- Phase A structural/security source checks: 29/29.
- Changed TypeScript/TSX files passed TypeScript transpile syntax checks: 9/9 (syntax only, not semantic typecheck).
- Existing membership benefit integration: 130/130.
- Existing Marketplace positive-price guard: 7/7.
- Existing Marketplace order transparency: 12/12.
- Existing curation reward-consent boundary: 13/13.
- Full Node 24.15 dependency-backed typecheck, lint, prebuild and Next.js build were not run. The available runtime is Node 22.16.0 and the archive has no `node_modules`; `tsc` cannot resolve React/Next dependencies in this environment.
- No Supabase migration, payment, GitHub push or Vercel deployment was performed. Production remains NOT APPROVED.
