# GreenHaven 0.338.181 — RUN528

## Platform checkout expansion

- Extended the shared checkout purpose registry with distinct community-create and marketplace-listing fee purposes. GHC durable fee debits now route through the shared internal-spend orchestrator while retaining server-generated quotes, user ownership, stable fee references, and the existing memory-only fallback behavior.
- Wrapped the membership GHC purchase in the shared atomic-purchase coordinator while preserving `ghc_purchase_membership` as the authority that commits the GHC debit and membership entitlement together. No split debit/grant sequence was introduced for database-backed membership purchases.
- Extended the PI earnings-spend purpose allowlist and the held PI-spend migration for the new fee purposes. This does not activate PI-balance checkout or change direct Pi Network provider-intent verification.
- Existing Marketplace order and Messaging Premium integrations remain in place.

## Safety and scope

- GHC utility ledger, PI earnings ledger, and direct Pi Network wallet/provider payments remain separate. No exchange rate, conversion, or combined ledger was introduced.
- Digital/service checkout is not represented as complete: the current repository does not expose a single verified durable internal-balance purchase/fulfillment adapter for every such product. Existing provider payment-intent fulfillment remains authoritative and must not be bypassed.
- Refunds remain domain-owned. This slice does not invent generic refunds or issue credits without a verified original debit/payment and an atomic domain-specific recovery path.
- Candidate PI earnings-spend migration remains `REVIEW_REQUIRED / HOLD_VALIDATION`; no migration was applied. No Testnet/Mainnet provider setting or production deployment was changed.

## Verification

- Focused platform checkout static contract: 31 assertions passed.
- Phase 3 authority-boundary checks: 17/17 passed.
- Full static verification is being rerun after migration inventory regeneration; typecheck, lint, and production build require the pinned Node 24.15.0 runtime and installed dependencies.
- Production remains **NOT APPROVED** pending runtime verification, disposable PostgreSQL/Testnet rehearsal, payout lock-order and concurrency review, RLS/ACL/advisor checks, and domain-specific refund/fulfillment recovery tests.
