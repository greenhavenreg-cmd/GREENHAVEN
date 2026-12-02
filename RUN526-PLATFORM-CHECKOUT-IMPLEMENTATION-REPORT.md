# RUN527 — Platform checkout orchestration implementation report

**Source baseline:** `GREENHAVEN-0_338_177-RUN524-SUCCESS-MOMENTS-2026-11-29 (1).zip`  
**Package:** `gh-connect@0.338.180`  
**Scope:** shared platform checkout orchestration foundation; no production/Testnet database or provider flags changed.

## Implemented

- Added a typed shared internal payment orchestrator for GHC and PI with asset-specific ledger adapters and per-purchase accepted-asset rail policy.
- Added the server transport for an atomic PI earnings debit in 1e-7 atomic units.
- Added migration candidate `20261129130001_platform_checkout_pi_internal_spend.sql`. It is append-only, uses the PI earnings per-user advisory lock, checks the existing available balance, binds idempotency to amount and purpose, and restricts execution to `service_role`.
- Routed marketplace GHC balance debits through the shared orchestration helper while preserving the existing order claim, commission, order transition, and recovery flow.
- Registered the new migration as `REVIEW_REQUIRED / HOLD_VALIDATION` and regenerated the migration inventory.
- Added 18 static assertions and a platform checkout architecture/rollout note.

## Validation

- RUN527 platform checkout static assertions: **22/22 passed**.
- Existing Pi payment scope gate RUN523: **7/7 passed**.
- Existing Success Moments RUN524 regression gate: **34/34 passed**.
- Existing marketplace order transparency gate RUN459: **12/12 passed**.
- Migration inventory generator `--check`: **passed**, 251 migrations indexed.
- Full TypeScript/build verification: **not completed**. The runtime available here is Node 22.16.0 while the project pins Node `^24.15.0`; project dependencies are not installed in this environment, so the global TypeScript invocation fails on missing React/type dependencies. No claim of a clean build is made.

## Safety status

- No Supabase migration was applied. The Supabase CLI is unavailable in this environment, and the migration candidate is held for disposable PostgreSQL/Testnet rehearsal and lock-order/security review.
- No live wallet, ledger, membership entitlement, seller proceeds, payout, Pi SDK, or Mainnet configuration was changed.
- Marketplace GHC and Messaging Premium GHC are now wired to the shared helper. Membership, listing fees, services, community memberships, digital products, premium upgrades, and other adapters remain to be integrated and tested. The Pi earnings debit is not exposed as a customer-facing checkout option yet.
- Pi Network wallet payments remain on the existing provider intent and verification path. Internal PI earnings and GHC are not converted or combined.

## Next implementation gates

1. Validate and apply the PI earnings debit migration to disposable PostgreSQL/Testnet only after lock-order, RLS, grants, and advisor review.
2. Add and test the PI-balance checkout path on a purchase adapter with durable post-debit fulfillment and recovery.
3. Integrate remaining purchase adapters one at a time, preserving their domain-specific entitlement and settlement invariants.
4. Add platform-wide reconciliation for debit-to-purchase-to-fulfillment conservation, then run full Node 24.15.0 typecheck/build and end-to-end concurrency/failure tests.


## RUN527 follow-up

- Messaging Premium GHC durable spend now uses `executePlatformInternalSpend` with the existing server catalog price and validated stable reference.
- Legacy static contracts were updated to assert the shared orchestration boundary rather than requiring routes to call the lower-level GHC RPC transport directly.
- Full `npm run verify:static` passed. Release hygiene passed 17/17; Run #300 release integrity passed 22/22; Run #301 release-gate hardening passed 20/20.
