# RUN650 — Marketplace negotiation, buyer protection and financial reconciliation

**Version:** `0.338.262`  
**Date:** 2026-12-07  
**Status:** Source-only review candidate; migration is REVIEW_REQUIRED and unapplied.

## Implemented

### Negotiated offers and accepted-offer checkout
- Added durable buyer offers with seller inbox access, buyer history, seller accept/reject/counter and buyer counter-accept/withdraw actions.
- Offers are bound to canonical listing, buyer, seller, currency and a server-captured listing-price snapshot. Buyer offers cannot exceed the listing price.
- Offers expire after 48 hours; counteroffers and accepted offers receive bounded 24-hour windows.
- Accepted-offer checkout is integrated into `POST /api/marketplace/orders` through `gh_marketplace_order_create_from_offer`.
- The conversion RPC locks the accepted offer and listing, verifies ownership, state, expiry, seller, currency and unchanged listing/variant price snapshot, derives unit price only from the accepted offer row, reserves either legacy listing stock or the selected SKU variant stock and creates the canonical payment-pending order in one transaction.
- Variant offers are bound to the canonical SKU, snapshot the variant price/currency and cannot bypass the existing variant-selection or variant-reservation requirements.
- Offer conversion is single-use and buyer-idempotent. Existing order payment claim, GHC spend and PI payment-intent verification routes remain the only payment paths.

### Seller storefront management
- Added durable storefront identity, display name, bio, HTTPS-only logo/banner references, bounded policies and contact preferences.
- Authenticated seller update derives seller ID from the session. Public storefront reads return only the storefront profile through a bounded RPC projection.

### Buyer protection / returns
- Added one return case per canonical order, buyer idempotency, bounded reason codes and descriptions, seller approve/reject response, and seller ownership enforcement.
- Only payment-verified eligible orders can open a case. Delivered orders have a 14-day window; non-receipt claims can be opened before delivery confirmation.
- Approval does not issue a refund. Refund execution remains behind existing payment/refund authority and requires a separate verified workflow; no client action can directly credit funds.

### Multi-seller checkout recovery envelope
- Added same-buyer, same-currency checkout grouping for up to 20 existing orders, with idempotent group creation and validation that every order belongs to the buyer and is in an eligible state.
- This is explicitly a recovery envelope, not aggregate payment authorization. Each order retains its existing individual inventory reservation, payment claim, payment verification, commission and proceeds flow. No cross-seller pooled charge was introduced.

### Payment-to-ledger reconciliation
- Added authenticated, read-only reconciliation over canonical marketplace orders and their corresponding GHC `ghc_transactions` references or PI `ghc_payment_intents`, plus immutable `gh_marketplace_order_proceeds` snapshots.
- Returns per-order matched, missing-ledger, missing-intent, missing-proceeds or amount/status/snapshot mismatch classifications, including the immutable seller-net and platform-commission snapshot.
- Only narrow payment correlation fields are returned; reconciliation does not repair, settle, refund, or mutate a ledger.
- GHC comparison uses the canonical 4-decimal ledger precision; PI amount comparison uses the existing 0.001 tolerance.

## Migration

`supabase/migrations/20261207190000_run650_marketplace_offers_returns_storefront.sql`

Disposable database acceptance harness: `supabase/tests/run650_marketplace_offers_acceptance.sql` (read-only catalog/RLS/RPC/contract checks; not yet executed).

Status: **REVIEW_REQUIRED — not applied**. The migration adds offers, storefronts, return cases, checkout recovery groups and order correlation columns; it uses RLS deny-all policies and service-role-only RPCs. Review and rehearse against the exact target migration history before applying.

## Validation

Buyer listing details now expose a Make an Offer form, seller workspace exposes storefront/offer/return controls, buyer workspace exposes offer checkout and return requests, and both roles can inspect the read-only reconciliation panel. The RUN650 source-contract test passes 67/67 assertions and is registered in `prebuild:checks`, `pretypecheck` and `verify:static`. Migration inventory generation is repository-only and does not connect to Supabase.

Outstanding: live PostgreSQL syntax/acceptance/concurrency tests, full Node 24.15.x dependency-backed typecheck and Next production build, browser/mobile/Pi Browser E2E, and production reconciliation against actual transaction rows. This environment has Node 22.16.x and no installed project dependencies; no live database mutation, GitHub push or Vercel deployment was performed.

## Financial safety boundaries

- No client-supplied offer price is accepted at checkout.
- No payment intent is trusted without the existing order-bound server-side verification.
- No inventory reservation is bypassed.
- No commission, listing fee, seller proceeds, GHC/PI exchange or payout policy is changed.
- No refund is issued by opening or approving a return case.
- GHC and PI remain separate; checkout groups cannot mix currencies or authorize a pooled payment.
- Mainnet and payout execution safeguards remain unchanged.
