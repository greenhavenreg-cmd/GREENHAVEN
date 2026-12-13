# RUN649 — Marketplace verified reviews and seller responses

**Release candidate:** `0.338.261`  
**Base:** RUN648 (`0.338.260`)  
**Date:** 2026-12-07

## Implemented

- Replaced the order review submit UI's local-only domain write as the authority with `POST /api/marketplace/reviews`.
- Added `gh_marketplace_reviews`, a durable review ledger bound by foreign keys to canonical marketplace orders and listings.
- Database eligibility checks require the authenticated buyer to own the order, prohibit self-review, and require both `status='completed'` and `payment_status='verified'`.
- Enforced one review per canonical order, reviewer-scoped idempotency keys, rating bounds (1–5), bounded review text, row/advisory locking, RLS, deny-all client policies, and service-role-only RPC execution.
- Added bounded seller review summaries with aggregate count and average rating.
- Added one-time seller public responses; sellers cannot respond to reviews belonging to another seller, and a response cannot be overwritten with different content.
- Added `DurableSellerReviews` to listing detail. It reads canonical durable reviews, shows aggregate rating and seller responses, distinguishes empty data from outages, provides retry, and offers sellers a one-time response control.
- Added fail-closed rate limits, bounded request bodies, session-derived identity, private no-store responses and explicit idempotency handling to the API.
- Added a disposable-database SQL acceptance harness for RLS, RPC ACLs, canonical order eligibility and uniqueness constraints.
- Preserved existing order totals, payment verification, inventory, commission, proceeds, refunds, disputes and payout logic.

## Migration

`supabase/migrations/20261207180000_run649_verified_marketplace_reviews.sql`

Status: **REVIEW_REQUIRED — not applied**. Review the canonical schema and target database history before applying. No live database was changed.

## Validation performed

- RUN649 source-contract checks: 38/38.
- RUN648 buyer/seller relationship checks: 39/39.
- Marketplace regression checks: RUN410 10/10, RUN411 12/12, Phase 7 commerce 15/15, Phase 9.2 9/9, Phase 9.3 26/26, Phase 9.4 28/28.
- Release hygiene: 17/17; project truth: 11/11; migration inventory: 271/271 synchronized; dependency-lock integrity passed.
- Modified TypeScript/TSX files passed TypeScript transpile syntax checks.
- Full prebuild chain started and passed earlier gates but stopped when a dependency-backed JSX check could not resolve `typescript` because `node_modules` is absent. This is an environment limitation, not a passing full prebuild.

## Not certified

No live PostgreSQL acceptance/concurrency tests, full dependency-aware TypeScript check, Node 24.15.x Next production build, browser/mobile/Pi Browser E2E, GitHub push or Vercel deployment were performed. This is a source-level candidate, not production-certified.
