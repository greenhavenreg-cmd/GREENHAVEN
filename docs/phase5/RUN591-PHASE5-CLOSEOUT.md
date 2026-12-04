# RUN591 — Phase 5 marketplace and commerce implementation closeout

Date: 2026-12-03  
Baseline: RUN590 (`0.338.224`)  
Status: Phase 5 source implementation closeout for programme sequencing; external financial, database and operational certification remains open.

## Completed source-level commerce journey

- **Browse and listing authority:** mounted Marketplace browse/detail and seller listing APIs remain the active surface. Server listing state owns listing identity, seller, price, currency and availability; explicit zero stock remains unavailable rather than being coerced into stock.
- **Variants and inventory:** durable SKU rows carry seller-scoped SKU identity and separate on-hand/reserved inventory. Variant replacement is bounded and seller-owned; variant order creation locks listing/SKU rows; the legacy reservation path cannot bypass variant selection.
- **Cart and account boundaries:** cart is a convenience cache, namespaced by canonical verified account identity. Variant identity is retained; own-seller lines are excluded from checkout; successful checkout cleanup removes only the exact reserved line snapshots and preserves changed/unpaid recovery lines.
- **Order and checkout authority:** order creation requires a stable idempotency key. The database derives listing price, seller, currency, variant and stock under lock. Client price, seller, title, currency and totals are not trusted. Payment claims fence inventory before spend; payment recovery uses durable order state.
- **Buyer/seller order access:** order detail and list APIs are participant-scoped. The order timeline uses a durable journal and authenticated participant-scoped RPC.
- **Fulfilment:** authenticated seller/buyer actions support shipping, pickup and digital/service activation. Shipping metadata and tracking URL validation are bounded; delivery and buyer completion require verified payment and valid lifecycle state.
- **Disputes and cancellations:** dispute opening is bounded by the server-side eligibility window. Unpaid cancellation is supported; paid cancellation is blocked unless a separate authoritative refund path reconciles it.
- **Seller payout request:** request intake is durable and review-oriented. Intake does not imply a provider transfer or a paid state.

## Deliberately not claimed complete

The following are not implemented as a complete customer-facing and operationally certified product in this increment:

1. Authoritative refund execution, partial refunds, refund ledger reconciliation and payment-provider reversal recovery.
2. Full dispute adjudication, evidence workflow, operator decisioning, SLA/escalation and post-decision settlement.
3. Verified buyer reviews/ratings, moderation, eligibility and seller response lifecycle.
4. End-to-end seller payout approval, provider execution, webhook reconciliation and buyer/seller statement reconciliation for every rail.
5. A unified server checkout quote covering delivery fees, taxes, address validation, quote expiry and all goods/service booking variations.
6. Real-world carrier, pickup handoff, digital entitlement and bookable-service provider integrations.

These are explicit follow-on acceptance items, not silently inferred from the existing order status or payout-request surfaces. Generic order transitions cannot mint payment, refund or payout outcomes.

## Exit evidence

Focused source checks passed before RUN591: Phase 7 Marketplace 15/15; Phase 9 Marketplace transformation 20/20; seller experience 9/9; SKU variants 26/26; fulfilment 28/28; marketplace maturity 10/10; marketplace commerce reliability 12/12; order transparency 12/12; cart account isolation 8/8. RUN591 adds a consolidated source gate covering the authority boundaries and handoff.

## External acceptance still required

- Run migrations against a disposable PostgreSQL instance and prove migration order, grants, RLS, row-lock contention and rollback behavior.
- Execute buyer/seller two-account browser tests, including identity switching, replayed checkout, timeout-after-commit, stock contention, shipping/pickup/digital completion and participant privacy.
- Exercise payment/refund/payout providers only in approved sandbox environments, then reconcile every ledger and provider outcome.
- Run supported Node `24.15.0` dependency-backed build, typecheck and lint, plus browser/device, screen-reader, accessibility and measured-performance acceptance.

No production migration, provider action, live order, wallet mutation, payout execution, GitHub push or Vercel deployment was performed by RUN591.
