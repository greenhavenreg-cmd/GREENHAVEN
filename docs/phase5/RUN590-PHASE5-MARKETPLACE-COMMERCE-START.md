# RUN590 — Phase 5 marketplace and commerce foundation

Date: 2026-12-03  
Baseline: RUN589 (`0.338.224`)  
Status: Phase 5 started; first commerce authority and journey boundary pass.

## Mounted surface and server authority

The app shell mounts `components/ghc/marketplace-screen.tsx` through the lazy Marketplace screen. The screen is the active buyer/seller UI; similarly named domain helpers are not assumed to be the mounted authority.

The durable order APIs own critical purchase state:

- `POST /api/marketplace/orders` accepts listing ID, optional variant ID, quantity and an idempotency key. It deliberately ignores client-supplied price, seller, title, currency and total.
- `createReservedOrder` delegates authoritative listing price, seller, currency, listing status, variant and stock reservation to the database order-creation RPC under row lock.
- `GET /api/marketplace/orders` returns orders scoped to the authenticated buyer or seller.
- `POST /api/marketplace/orders/[orderId]/pay` checks authenticated buyer ownership, uses the durable order amount and currency, claims the reservation, and has a verified-payment recovery path to avoid asking for a second payment after an interrupted confirmation.
- The cart is a convenience cache only. Signed-in cart namespaces use a server-verified canonical identity. It is never the price, inventory or settlement authority.

## Phase 5 sequence

1. Browse, category, search and filter quality; preserve currency-group semantics.
2. Listing detail, media, options/variants, SKU and stock visibility.
3. Cart recovery and account switching; stale price and inventory reconciliation.
4. Checkout quote, address, fee disclosure, payment intent, reservation expiry and retry.
5. Buyer orders, seller centre, order timeline, participant privacy and support.
6. Shipping, pickup and digital fulfilment; service bookings/quotes remain a separate product journey.
7. Cancellation, refund, dispute, review, payout and seller analytics.

## First exit checks

- Buyer/seller two-account access denial and participant-only order visibility.
- Stock contention and duplicate checkout under disposable PostgreSQL.
- Timeout-after-commit and verified-payment recovery without duplicate spend.
- Currency and amount integrity; no comparison or conversion between nominal GHC and Pi amounts.
- Listing media ownership, variant identity and seller permission boundaries.
- Fulfilment evidence, dispute eligibility, refund and payout reconciliation.

## Scope protection

No order, payment, inventory, seller payout, database migration or provider state was changed during this increment. Marketplace work is source-level and test-contract preparation only until disposable database and sandbox evidence exists.
