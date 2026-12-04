# RUN589 — Phase 4 wallet, payments, economy, rewards and membership discovery

Date: 2026-12-03  
Status: discovery and architecture mapping only; no financial mutation.

## Scope

Phase 4 covers GHC wallet, Pi wallet consent, balances, ledger, transfers, payment requests, purchases, withdrawals, transaction PIN, earnings, missions, rewards, claims, cashback, maturity, membership plans, entitlements, renewals, referrals and financial notifications.

## Current authority map

| Concern | Current source of truth / entry point | Review requirement |
|---|---|---|
| Wallet read model | `GET /api/economy/wallet/summary`, `lib/domains/wallet-v2.ts`, `contexts/domains/wallet-read-provider.tsx` | User-bound response, available/pending/locked split, ledger reconciliation, stale/degraded state |
| Ledger rules | `lib/domains/economy-ledger.ts`, `lib/domains/economy-authority.ts` | Posted/pending/reversed/expired lifecycle, immutable source event, user isolation |
| Transfers | `app/api/economy/transfers/*`, `app/api/economy/transfer-requests/*` | Idempotency, atomic debit/credit, ownership, duplicate and ambiguous outcomes |
| Spend and checkout | `app/api/economy/ledger/spend/*`, `app/api/economy/purchase-ghc/*`, `app/api/economy/packs/*` | Quote expiry, fee disclosure, inventory/order consistency, payment-provider confirmation |
| Earnings and withdrawals | `app/api/economy/earnings/*`, `app/api/economy/withdrawals/*` | Eligibility, reservation/hold lifecycle, step-up, payout proof, retry and auto-refund |
| Rewards and cashback | `app/api/economy/rewards/*`, `app/api/economy/missions/*` | Eligibility, maturity, claim idempotency, reconciliation and user-visible status |
| Membership | `lib/domains/membership-domain.ts`, membership API routes and entitlement catalog | Entitlement authority, renewal/expiry, downgrade and cross-feature reconciliation |
| Pi wallet consent | `lib/client/pi-wallet-consent.ts`, `lib/server/identity/wallet-consent.ts` | Consent is explicit, revocable and distinct from Pi login identity |

## Required Phase 4 engineering sequence

1. Trace every wallet read/write API to domain service, RPC, SQL migration, RLS and provider boundary.
2. Build a canonical ledger/event matrix: transaction type, sign, status transitions, source event, reference/idempotency key, owner, reversals and reconciliation query.
3. Verify atomic transfer and spend paths under concurrency, retry, timeout-after-commit and duplicate delivery.
4. Reconcile available, reserved, pending, locked, escrow and ledger values; never infer spendable value from a cached display number.
5. Trace Pi payment create/approve/complete/cancel and webhook reconciliation; explicitly model provider outcome unknown and late callbacks.
6. Reconstruct wallet screens and timelines around authoritative states, fees, quotes, confirmation, step-up, recovery and support.
7. Rework rewards, missions, cashback and membership entitlements only after their durable authority and idempotency contracts are verified.
8. Add account-switch, multi-device, RLS, negative authorization, accessibility and production-like performance tests.

## Financial safety constraints

- Pi and GHC remain separate assets; no client-side conversion or implied exchange rate.
- Client components are presentation/orchestration only; server/domain/database owns money movement.
- No balance changes without a durable ledger entry and source event.
- A provider callback alone is not sufficient without signature/identity and payment-intent reconciliation.
- Never report success while the provider or ledger outcome is ambiguous.
- No live financial writes, migrations, provider calls or Testnet activation are part of this discovery increment.

## First implementation target

Wallet overview and ledger transparency, beginning with read-model reconciliation and the complete wallet summary/ledger data trace. Mutating transfer/withdrawal/claim paths remain untouched until the trace and concurrency tests are complete.
