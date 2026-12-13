# RUN590 — Phase 4 financial-system implementation closeout

Date: 2026-12-03  
Baseline: RUN589 (`0.338.224`)  
Status: source implementation closeout for programme progression; production financial certification remains open.

## Implemented in this increment

1. Wallet V2 snapshots now pass a dedicated reconciliation predicate before the provider promotes them to the ready/server display state. The predicate requires `available + locked = ledger`, non-negative available, pending and ledger invariants.
2. The mounted wallet screen no longer falls back to a local/domain cache for available, pending or locked GHC values. It shows an unavailable state until an account-bound server snapshot is confirmed.
3. The zero-balance message is gated on a confirmed server wallet; loading or unavailable data is no longer presented as a genuine zero balance.
4. Corrected the server wallet provider's membership display mapping: the V2 snapshot does not expose a membership tier, so the read-only wallet projection now explicitly uses `null` rather than an undeclared local variable.
5. Added RUN590 source-contract checks and runtime assertions for account identity and ledger reconciliation.

## Phase 4 authority and coverage

| Area | Source authority traced | Remaining certification |
|---|---|---|
| Wallet overview and GHC ledger | `GET /api/economy/wallet/summary`; `ghc_wallet_v2_snapshot`; wallet V2 normalizer and provider | Disposable PostgreSQL, target DB history/RLS, cross-account browser test |
| Transfers and requests | `/api/economy/transfers/*`; `/api/economy/transfer-requests/*`; `ghc_execute_transfer` lineage | Concurrent duplicate/replay and timeout-after-commit integration tests |
| Spend and checkout | `/api/economy/ledger/spend/*`; platform checkout and spend RPC | Payment sandbox, ledger reconciliation under concurrency |
| Pi payments | `/api/payments/intents/*`, create/approve/complete/recover/cancel, payment intent store and provider reconciliation | Signed provider callbacks and Testnet/operator acceptance |
| Withdrawals and earnings | GHC withdrawal request/settlement; Pi earnings payout reservation, authorization and payout history | End-to-end payout recovery, provider outcome ambiguity and operator sign-off |
| Rewards and cashback | reward claim/maturity and Pi cashback entitlement/A2U RPC chain | Claim concurrency, replay and provider receipt mismatch tests |
| Membership | status, benefits, lifecycle, entitlement catalog and renewal paths | Target DB entitlement reconciliation and renewal/expiry end-to-end |
| Transaction security | transaction PIN, wallet authorization and withdrawal PIN boundaries | Device/browser step-up and recovery acceptance |

## Safety findings and constraints

- GHC and Pi remain separate assets; no client-side conversion is introduced.
- Wallet presentation is read-only and server-authoritative. Local cache values are not a fallback financial source.
- Transfer, spend, withdrawal, reward and membership mutation authorities remain server/domain/database owned.
- Existing migration definitions and static RPC source traces do not prove that the target database has those migrations or grants applied.
- No live ledger mutation, payment, withdrawal, Pi provider call, production migration or Testnet activation was performed.

## Verification

- RUN590 Phase 4/5 source gate: 22 assertions passed.
- RUN590 wallet reconciliation runtime test: 6 assertions passed.
- Existing RUN582 financial API boundary audit and RUN583 RPC-to-SQL trace remain part of the full static verification chain.
- Full supported-runtime build, dependency-backed typecheck/lint, disposable-Postgres concurrency, browser/device, provider sandbox/Testnet and target-environment reconciliation remain required.

## Exit status

Phase 4 implementation is closed for programme sequencing, not certified for production money movement. The release remains review-only until the open certification work above is complete.
