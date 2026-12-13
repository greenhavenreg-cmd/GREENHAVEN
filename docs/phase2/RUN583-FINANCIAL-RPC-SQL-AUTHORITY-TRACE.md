# RUN583 — Financial RPC-to-SQL Authority Trace

**Baseline:** RUN582 review candidate, package 0.338.224  
**Scope:** Six RUN582 high-risk API surfaces plus the connected payout/claim RPC chain.  
**Method:** Static source trace across route handlers, server helpers and named migration definitions. No live database, deployed ACL, RLS catalog, provider or transaction was queried.

## Trace matrix

| API / caller | RPC | SQL source | Tables / authority |
|---|---|---|---|
| app/api/economy/withdrawals/route.ts | ghc_withdrawal_create | supabase/migrations/20261022010057_ghc_balance_lock_and_spendable.sql | ghc_withdrawal_requests — Create GHC-to-Pi withdrawal request; no Pi transfer is sent by this route. |
| app/api/economy/withdrawals/route.ts | ghc_withdrawal_locked_ghc | supabase/migrations/20261022010040_ghc_withdrawal_requests.sql | ghc_withdrawal_requests — Read active withdrawal reservations for spendable-balance calculation. |
| app/api/economy/withdrawals/operator/route.ts | ghc_withdrawal_set_status | supabase/migrations/20261022010040_ghc_withdrawal_requests.sql | ghc_withdrawal_requests — Apply a privileged non-completion operator status transition. |
| app/api/economy/withdrawals/operator/route.ts | ghc_withdrawal_settle | supabase/migrations/20261022010058_ghc_withdrawal_settle_atomic.sql | ghc_withdrawal_requests; ghc_transactions — Atomically debit GHC and complete an operator-approved withdrawal. |
| app/api/economy/rewards/claim/route.ts | ghc_claim_pending | supabase/migrations/20261108110001_phase3_wallet_rewards_membership_concurrency_recovery.sql | ghc_pending_transactions; ghc_transactions — Claim only a hold owned by the authenticated user and post the ledger credit. |
| app/api/economy/rewards/claim/route.ts | ghc_wallet_snapshot | supabase/migrations/20261022010065_ghc_wallet_snapshot_spendable.sql | ghc_transactions; ghc_withdrawal_requests — Return the legacy wallet snapshot consumed by the claim response helper. |
| app/api/economy/wallet/summary/route.ts | ghc_wallet_v2_snapshot | supabase/migrations/20261023010002_ghc_wallet_v2_authoritative_snapshot.sql | ghc_transactions; ghc_withdrawal_requests — Read-only wallet projection scoped by authenticated user ID. |
| app/api/payments/complete/route.ts | gh_tip_settle_verified | supabase/migrations/20261022010111_gh_verified_tip_settlement_payout_reconciliation.sql | gh_tip_intents; gh_tip_settlements — Create creator payable only after route re-queries and verifies Pi provider payment. |
| app/api/economy/earnings/withdrawals/route.ts | gh_pi_earnings_payout_create | supabase/migrations/20261110125500_pi_wallet_address_binding_and_verified_a2u_diagnostics.sql | gh_pi_earnings_payout_requests; gh_earnings_ledger — Reserve gross earnings amount, snapshot verified wallet destination and enforce one active payout. |
| app/api/economy/earnings/withdrawals/route.ts | gh_pi_earnings_payout_list_owned | supabase/migrations/20261125120000_run396_pi_payout_history_rpc.sql | gh_pi_earnings_payout_requests — Return bounded, read-only payout history projection. |
| app/api/economy/rewards/pi-cashback/claim/route.ts | gh_pi_cashback_a2u_begin | supabase/migrations/20261029010004_pi_cashback_testnet_a2u_payouts.sql | gh_pi_cashback_entitlements; gh_pi_cashback_a2u_payouts; gh_pi_a2u_sequence_lease — Select finalized entitlement, bind recipient and acquire shared A2U lease. |
| app/api/economy/rewards/pi-cashback/claim/route.ts | gh_pi_cashback_a2u_update | supabase/migrations/20261029010004_pi_cashback_testnet_a2u_payouts.sql | gh_pi_cashback_a2u_payouts; gh_pi_a2u_sequence_lease — Fence provider execution-state transitions with the active lease. |
| app/api/economy/rewards/pi-cashback/claim/route.ts | gh_pi_cashback_a2u_settle | supabase/migrations/20261029010004_pi_cashback_testnet_a2u_payouts.sql | gh_pi_cashback_a2u_payouts — Persist completed provider receipt binding and mark cashback payout paid. |

## Findings

### Confirmed from source

1. **GHC withdrawal creation is a request, not an instant transfer.** The API authenticates the session, rate-limits, bounds JSON, requires a client idempotency key, recalculates the approved rate server-side, and delegates reservation/balance checks to ghc_withdrawal_create. The migration serializes on the per-user balance advisory lock, checks an existing idempotency key and computes active locks before inserting.
2. **GHC settlement has a separate atomic debit path.** ghc_withdrawal_settle locks the request row, uses the shared balance lock, checks for an existing debit, and writes the ledger debit and completed request in one transaction. It is a privileged operator path, not the user-facing request endpoint.
3. **Pending reward claims are user-scoped at both layers.** The API ignores client-supplied amount/user/balance fields and passes the authenticated user ID with the hold ID. The migration selects the pending row by both user and hold, locks it, checks eligibility and writes an idempotent ledger entry.
4. **Wallet reads have two distinct snapshot paths.** The Wallet Summary route calls ghc_wallet_v2_snapshot directly through the social RPC wrapper; the post-claim response helper calls the legacy ghc_wallet_snapshot RPC. Both derive the user ID from the authenticated session at the route boundary, but their response contracts differ and should be reconciled before retiring either function. The V2 snapshot reads ledger and withdrawal reservations; escrow remains explicitly unconfigured/zero in this source.
5. **Pi earnings payout creation snapshots the authorized destination.** The final source definition validates integer atomic units, arithmetic (gross = fee + net), Testnet-only network, idempotency fingerprint, one active payout and active wallet authorization; it snapshots recipient UID/address and reserves gross earnings. Settlement checks provider receipt fields, destination address, amount, network, metadata, transaction ID and completion/verification flags before ledger settlement.
6. **Pi payout history uses a bounded owner filter.** The SQL projection filters by user_id, limits to at most 50 and emits a restricted set of fields. The route also filters and validates the response shape.
7. **Tip settlement is payable creation, not creator disbursement.** The route re-queries Pi and checks completed + transaction verified + amount + txid before calling the service-role RPC. SQL rechecks tipper/payment-intent binding, amount, currency and terminal state, then creates a payable row idempotently.
8. **Pi payout execution is fenced by two leases.** The execute route first retrieves a request with both request ID and authenticated user ID, then acquires the shared global Pi A2U sequence lease and a per-request lease. The settlement RPC validates the persisted request, wallet destination snapshot and provider receipt before settling the ledger.
9. **Cashback A2U is explicitly Pi Testnet.** The migration constrains network to Pi Testnet, uses a shared A2U sequence lease, binds payout to a finalized entitlement and recipient, and fences state changes. The route validates provider payment before asking SQL to settle, then reconciles the unified earnings ledger.

### Hardening items requiring a controlled follow-up

- **SECURITY DEFINER search path:** selected historical definitions use SET search_path = public (including GHC spend/transfer/withdrawal create/settle, both wallet snapshot functions, verified tip settlement and seller payout reconciliation). Standardize these after checking every referenced object and function dependency: use a trusted explicit path with pg_catalog first and pg_temp last, schema-qualify sensitive references, then validate on disposable PostgreSQL. Do not blindly rewrite production SQL.
- **Cashback evidence trust boundary:** the cashback settlement RPC receives an evidence hash and payment/tx identifiers, while provider verification occurs in the server route. The database cannot independently prove that the hash corresponds to a genuine Pi provider receipt. Keep the RPC service-role-only and add a stronger signed/immutable receipt boundary or independently re-queryable receipt record before any live enablement.
- **Service-role blast radius:** these RPCs accept explicit user IDs and rely on the API to derive those IDs from the authenticated principal. Confirm no service-role key is reachable from browser bundles, client-callable proxy routes or logs; then add negative cross-account tests for every endpoint and worker.
- **Migration authority:** several RPCs are redefined in later migrations and the canonical install snapshot contains repeated historical definitions. The final applied definition must be derived from the exact migration history for each target environment, not guessed from the first matching file.
- **Cross-cutting static checks:** the RLS audit initially flagged a held Web Push worker-state proposal table. Source review confirmed RLS is enabled, client grants are revoked and service_role is granted narrowly; the static audit now records it as intentionally service-managed with no client policy. The economy DB-boundary test also contained stale expectations for direct AbortSignal calls at call sites; the shared Supabase REST/RPC clients own AbortSignal creation, so the test now verifies explicit 8-second timeoutMs forwarding. Both checks pass after correcting the test inventory/contract, without changing transaction behavior.

## Additional cross-cutting verification

- Static RLS coverage: 179 table names have explicit RLS enablement across migrations and held proposals; 141 have policy definitions and 38 are explicitly reviewed as service-managed/no-client-policy. This is source coverage only.
- Economy database boundary contract: 10/10 passed after correcting stale test expectations to inspect timeoutMs forwarding into the shared Supabase REST/RPC clients.
- SECURITY DEFINER source ACL check: 524 declarations passed the source-level search_path + PUBLIC execute revoke check. This does not prove effective grants or deployed catalog state.
- Pi earnings execution, receipt/lease fencing and shared A2U lane: 21/21, 13/13 and 12/12 passed; wallet authorization: 27/27; cross-feature wallet reconciliation: 32/32.

## Evidence limits and release gate

This is not a live security certification. It does not prove actual grants, function owners, RLS policies, table privileges, SECURITY DEFINER owner properties, deployed migration parity, provider signatures, database transaction behavior or two-account isolation. No SQL was applied and no production DB was contacted. Before live payout enablement, run the SQL catalog audit, disposable-Postgres concurrency/idempotency tests, cross-account denial tests, provider replay/receipt mismatch tests, duplicate-submit recovery and ledger invariants.

## Automated source checks

- PASS — ghc_withdrawal_create: route references RPC: app/api/economy/withdrawals/route.ts → lib/server/economy/withdrawal.ts
- PASS — ghc_withdrawal_create: migration defines function: supabase/migrations/20261022010057_ghc_balance_lock_and_spendable.sql
- PASS — ghc_withdrawal_create: function revokes PUBLIC execute: Migration source ACL pattern; verify deployed ACL independently.
- PASS — ghc_withdrawal_create: service_role execute grant: Migration source grant pattern; deployed grants not queried.
- PASS — ghc_withdrawal_locked_ghc: route references RPC: app/api/economy/withdrawals/route.ts → lib/server/economy/withdrawal.ts
- PASS — ghc_withdrawal_locked_ghc: migration defines function: supabase/migrations/20261022010040_ghc_withdrawal_requests.sql
- PASS — ghc_withdrawal_locked_ghc: function revokes PUBLIC execute: Migration source ACL pattern; verify deployed ACL independently.
- PASS — ghc_withdrawal_locked_ghc: service_role execute grant: Migration source grant pattern; deployed grants not queried.
- PASS — ghc_withdrawal_set_status: route references RPC: app/api/economy/withdrawals/operator/route.ts → lib/server/economy/withdrawal.ts
- PASS — ghc_withdrawal_set_status: migration defines function: supabase/migrations/20261022010040_ghc_withdrawal_requests.sql
- PASS — ghc_withdrawal_set_status: function revokes PUBLIC execute: Migration source ACL pattern; verify deployed ACL independently.
- PASS — ghc_withdrawal_set_status: service_role execute grant: Migration source grant pattern; deployed grants not queried.
- PASS — ghc_withdrawal_settle: route references RPC: app/api/economy/withdrawals/operator/route.ts → lib/server/economy/withdrawal.ts
- PASS — ghc_withdrawal_settle: migration defines function: supabase/migrations/20261022010058_ghc_withdrawal_settle_atomic.sql
- PASS — ghc_withdrawal_settle: function revokes PUBLIC execute: Migration source ACL pattern; verify deployed ACL independently.
- PASS — ghc_withdrawal_settle: service_role execute grant: Migration source grant pattern; deployed grants not queried.
- PASS — ghc_claim_pending: route references RPC: app/api/economy/rewards/claim/route.ts → lib/server/economy/db.ts
- PASS — ghc_claim_pending: migration defines function: supabase/migrations/20261108110001_phase3_wallet_rewards_membership_concurrency_recovery.sql
- PASS — ghc_claim_pending: function revokes PUBLIC execute: Migration source ACL pattern; verify deployed ACL independently.
- PASS — ghc_claim_pending: service_role execute grant: Migration source grant pattern; deployed grants not queried.
- PASS — ghc_wallet_snapshot: route references RPC: app/api/economy/rewards/claim/route.ts → lib/server/economy/db.ts
- PASS — ghc_wallet_snapshot: migration defines function: supabase/migrations/20261022010065_ghc_wallet_snapshot_spendable.sql
- PASS — ghc_wallet_snapshot: function revokes PUBLIC execute: Migration source ACL pattern; verify deployed ACL independently.
- PASS — ghc_wallet_snapshot: service_role execute grant: Migration source grant pattern; deployed grants not queried.
- PASS — ghc_wallet_v2_snapshot: route references RPC: app/api/economy/wallet/summary/route.ts → app/api/economy/wallet/summary/route.ts
- PASS — ghc_wallet_v2_snapshot: migration defines function: supabase/migrations/20261023010002_ghc_wallet_v2_authoritative_snapshot.sql
- PASS — ghc_wallet_v2_snapshot: function revokes PUBLIC execute: Migration source ACL pattern; verify deployed ACL independently.
- PASS — ghc_wallet_v2_snapshot: service_role execute grant: Migration source grant pattern; deployed grants not queried.
- PASS — gh_tip_settle_verified: route references RPC: app/api/payments/complete/route.ts → app/api/payments/complete/route.ts
- PASS — gh_tip_settle_verified: migration defines function: supabase/migrations/20261022010111_gh_verified_tip_settlement_payout_reconciliation.sql
- PASS — gh_tip_settle_verified: function revokes PUBLIC execute: Migration source ACL pattern; verify deployed ACL independently.
- PASS — gh_tip_settle_verified: service_role execute grant: Migration source grant pattern; deployed grants not queried.
- PASS — gh_pi_earnings_payout_create: route references RPC: app/api/economy/earnings/withdrawals/route.ts → lib/server/earnings/unified-ledger.ts
- PASS — gh_pi_earnings_payout_create: migration defines function: supabase/migrations/20261110125500_pi_wallet_address_binding_and_verified_a2u_diagnostics.sql
- PASS — gh_pi_earnings_payout_create: function revokes PUBLIC execute: Migration source ACL pattern; verify deployed ACL independently.
- PASS — gh_pi_earnings_payout_create: service_role execute grant: Migration source grant pattern; deployed grants not queried.
- PASS — gh_pi_earnings_payout_list_owned: route references RPC: app/api/economy/earnings/withdrawals/route.ts → app/api/economy/earnings/withdrawals/route.ts
- PASS — gh_pi_earnings_payout_list_owned: migration defines function: supabase/migrations/20261125120000_run396_pi_payout_history_rpc.sql
- PASS — gh_pi_earnings_payout_list_owned: function revokes PUBLIC execute: Migration source ACL pattern; verify deployed ACL independently.
- PASS — gh_pi_earnings_payout_list_owned: service_role execute grant: Migration source grant pattern; deployed grants not queried.
- PASS — gh_pi_cashback_a2u_begin: route references RPC: app/api/economy/rewards/pi-cashback/claim/route.ts → app/api/economy/rewards/pi-cashback/claim/route.ts
- PASS — gh_pi_cashback_a2u_begin: migration defines function: supabase/migrations/20261029010004_pi_cashback_testnet_a2u_payouts.sql
- PASS — gh_pi_cashback_a2u_begin: function revokes PUBLIC execute: Migration source ACL pattern; verify deployed ACL independently.
- PASS — gh_pi_cashback_a2u_begin: service_role execute grant: Migration source grant pattern; deployed grants not queried.
- PASS — gh_pi_cashback_a2u_update: route references RPC: app/api/economy/rewards/pi-cashback/claim/route.ts → app/api/economy/rewards/pi-cashback/claim/route.ts
- PASS — gh_pi_cashback_a2u_update: migration defines function: supabase/migrations/20261029010004_pi_cashback_testnet_a2u_payouts.sql
- PASS — gh_pi_cashback_a2u_update: function revokes PUBLIC execute: Migration source ACL pattern; verify deployed ACL independently.
- PASS — gh_pi_cashback_a2u_update: service_role execute grant: Migration source grant pattern; deployed grants not queried.
- PASS — gh_pi_cashback_a2u_settle: route references RPC: app/api/economy/rewards/pi-cashback/claim/route.ts → app/api/economy/rewards/pi-cashback/claim/route.ts
- PASS — gh_pi_cashback_a2u_settle: migration defines function: supabase/migrations/20261029010004_pi_cashback_testnet_a2u_payouts.sql
- PASS — gh_pi_cashback_a2u_settle: function revokes PUBLIC execute: Migration source ACL pattern; verify deployed ACL independently.
- PASS — gh_pi_cashback_a2u_settle: service_role execute grant: Migration source grant pattern; deployed grants not queried.
- PASS — SECURITY DEFINER search-path risk inventory captured: Follow-up required for: ghc_execute_spend, ghc_execute_transfer, ghc_withdrawal_create, ghc_withdrawal_settle, ghc_wallet_v2_snapshot, ghc_wallet_snapshot, gh_tip_intent_bind_payment_intent, gh_tip_intent_get_for_tipper, gh_tip_settle_verified, gh_seller_payout_record_pi_confirmation, gh_seller_payout_transition, ghc_withdrawal_locked_ghc, ghc_withdrawal_set_status

**Result:** 53/53 source assertions passed. This count is source evidence only.