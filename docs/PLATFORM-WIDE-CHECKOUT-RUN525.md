# Platform-wide checkout — RUN525 implementation slice

## Architecture boundary

`lib/server/payments/platform-checkout.ts` is the shared internal-balance orchestration boundary. Purchase-specific adapters must authenticate the buyer, resolve a canonical product/order/entitlement and price from server-owned state, verify seller/provider eligibility, and supply a stable idempotency reference. The orchestrator then selects exactly one asset ledger:

- **GHC balance:** existing `ghc_execute_spend` authority and GHC numeric(18,4) ledger semantics.
- **PI earnings balance:** new `gh_earnings_spend` candidate RPC, denominated in 1e-7 PI atomic units and limited to already-available entries in `gh_earnings_ledger_entries`.
- **Pi Network wallet:** remains the existing Pi SDK + server payment-intent/provider-verification flow. It is not an internal-balance debit and is not routed through either ledger adapter.

No conversion, netting, or fallback between assets is permitted. A purchase adapter must pass the purchase's accepted-asset policy; a seller or service that accepts PI but not GHC must not be offered GHC checkout. The helper's `eligibleCheckoutRails` function centralizes the policy-to-rail mapping, but callers remain responsible for obtaining the accepted asset policy from the authoritative purchase record.

## Implemented in this slice

- Shared typed internal spend orchestration for PI and GHC, with no shared balance authority.
- PI amount conversion to atomic units before RPC invocation.
- Candidate append-only PI earnings debit RPC with per-user advisory locking, idempotency binding, available-balance enforcement, and service-role-only execution.
- Marketplace GHC order debit now calls the shared orchestrator rather than its ledger transport directly.
- Migration inventory records the new PI spend RPC as `REVIEW_REQUIRED / HOLD_VALIDATION`.
- Static assertions cover asset separation, the PI lock/idempotency/ACL contract, and the marketplace GHC adapter wiring.

## Explicitly not enabled / remaining integration

This is an incremental foundation, **not yet a claim that every purchase surface has migrated**. Membership purchase still uses its existing atomic membership-specific RPC because payment and entitlement activation are coupled. Pi Network wallet checkout still uses its provider intent lifecycle. The remaining adapters must be migrated and tested one by one: membership tiers/renewals, listing fees, digital products, services/bookings, community memberships, premium upgrades, and creator/sponsored purchases. Each adapter must keep its own effect/entitlement transaction atomic or provide a durable reconciliation state before it can use this generic internal debit.

Do not expose `pi_balance` in a buyer UI until the PI spend migration is rehearsed and applied to Testnet, the balance/withdrawal concurrency lock is proven, and a purchase adapter has a durable post-debit fulfillment/recovery path. Do not mark a purchase paid merely because a debit RPC timed out; retry with the same reference and reconcile the ledger before deciding whether to fulfill or compensate.

## Required validation before Testnet application

1. Generate the migration using the installed Supabase CLI workflow in the project toolchain (the CLI was unavailable in this implementation environment); reconcile the generated file/version before committing.
2. Rehearse against the exact PostgreSQL 17 Testnet schema on a disposable database first.
3. Verify the shared `gh_earnings:` advisory-lock convention against credit, payout reserve, payout release, settlement, reversal, and dispute RPCs.
4. Test insufficient balance, malformed/overprecision amounts, exact-reference retry, conflicting-reference reuse, parallel spends, spend-vs-payout races, and transport-timeout recovery.
5. Run Supabase security advisors; confirm RLS remains enabled, client roles cannot execute the function, and service_role is the only executable role.
6. Verify each product adapter's amount and currency are derived from server-owned product/order data, not request body fields.
7. Keep Testnet/Mainnet and Pi provider feature flags unchanged until independent release approval.

## Operational invariants

- PI earnings available balance is spendable only after the source ledger posts it as `available`; pending, reserved, paid, reversed, and disputed amounts are not available.
- Spending PI earnings creates an immutable `debit` row; it does not consume the Pi Network wallet balance and does not alter payout records.
- GHC spending remains in the GHC ledger and does not affect PI earnings.
- Every purchase uses a stable, user-scoped reference and rejects conflicting reuse.
- Payment verification, fulfillment, seller settlement, and entitlement activation remain separate states with idempotent recovery.
