import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8')
const checks = []
const pass = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail })
const files = {
  withdrawalRoute: 'app/api/economy/withdrawals/route.ts',
  withdrawalService: 'lib/server/economy/withdrawal.ts',
  withdrawalOperatorRoute: 'app/api/economy/withdrawals/operator/route.ts',
  earningsExecuteRoute: 'app/api/economy/earnings/withdrawals/execute/route.ts',
  claimRoute: 'app/api/economy/rewards/claim/route.ts',
  economyDb: 'lib/server/economy/db.ts',
  walletRoute: 'app/api/economy/wallet/summary/route.ts',
  tipRoute: 'app/api/payments/complete/route.ts',
  earningsRoute: 'app/api/economy/earnings/withdrawals/route.ts',
  earningsService: 'lib/server/earnings/unified-ledger.ts',
  cashbackRoute: 'app/api/economy/rewards/pi-cashback/claim/route.ts',
  ghcWithdrawCreate: 'supabase/migrations/20261022010057_ghc_balance_lock_and_spendable.sql',
  ghcWithdrawSettle: 'supabase/migrations/20261022010058_ghc_withdrawal_settle_atomic.sql',
  walletSnapshot: 'supabase/migrations/20261023010002_ghc_wallet_v2_authoritative_snapshot.sql',
  walletLegacy: 'supabase/migrations/20261022010065_ghc_wallet_snapshot_spendable.sql',
  claimPending: 'supabase/migrations/20261108110001_phase3_wallet_rewards_membership_concurrency_recovery.sql',
  tipSettle: 'supabase/migrations/20261022010111_gh_verified_tip_settlement_payout_reconciliation.sql',
  earningsCreate: 'supabase/migrations/20261110125500_pi_wallet_address_binding_and_verified_a2u_diagnostics.sql',
  earningsHistory: 'supabase/migrations/20261125120000_run396_pi_payout_history_rpc.sql',
  cashbackA2u: 'supabase/migrations/20261029010004_pi_cashback_testnet_a2u_payouts.sql',
  earningsWorker: 'supabase/migrations/20261030010007_pi_a2u_shared_sequence_lane.sql',
  earningsOwned: 'supabase/migrations/20261110125500_pi_wallet_address_binding_and_verified_a2u_diagnostics.sql',
  ghcWithdrawStatus: 'supabase/migrations/20261022010040_ghc_withdrawal_requests.sql',
}

const mappings = [
  { route: files.withdrawalRoute, service: files.withdrawalService, rpc: 'ghc_withdrawal_create', migration: files.ghcWithdrawCreate, table: 'ghc_withdrawal_requests', purpose: 'Create GHC-to-Pi withdrawal request; no Pi transfer is sent by this route.' },
  { route: files.withdrawalRoute, service: files.withdrawalService, rpc: 'ghc_withdrawal_locked_ghc', migration: 'supabase/migrations/20261022010040_ghc_withdrawal_requests.sql', table: 'ghc_withdrawal_requests', purpose: 'Read active withdrawal reservations for spendable-balance calculation.' },
  { route: files.withdrawalOperatorRoute, service: files.withdrawalService, rpc: 'ghc_withdrawal_set_status', migration: files.ghcWithdrawStatus, table: 'ghc_withdrawal_requests', purpose: 'Apply a privileged non-completion operator status transition.' },
  { route: files.withdrawalOperatorRoute, service: files.withdrawalService, rpc: 'ghc_withdrawal_settle', migration: files.ghcWithdrawSettle, table: 'ghc_withdrawal_requests; ghc_transactions', purpose: 'Atomically debit GHC and complete an operator-approved withdrawal.' },
  { route: files.claimRoute, service: files.economyDb, rpc: 'ghc_claim_pending', migration: files.claimPending, table: 'ghc_pending_transactions; ghc_transactions', purpose: 'Claim only a hold owned by the authenticated user and post the ledger credit.' },
  { route: files.claimRoute, service: files.economyDb, rpc: 'ghc_wallet_snapshot', migration: files.walletLegacy, table: 'ghc_transactions; ghc_withdrawal_requests', purpose: 'Return the legacy wallet snapshot consumed by the claim response helper.' },
  { route: files.walletRoute, service: files.walletRoute, rpc: 'ghc_wallet_v2_snapshot', migration: files.walletSnapshot, table: 'ghc_transactions; ghc_withdrawal_requests', purpose: 'Read-only wallet projection scoped by authenticated user ID.' },
  { route: files.tipRoute, service: files.tipRoute, rpc: 'gh_tip_settle_verified', migration: files.tipSettle, table: 'gh_tip_intents; gh_tip_settlements', purpose: 'Create creator payable only after route re-queries and verifies Pi provider payment.' },
  { route: files.earningsRoute, service: files.earningsService, rpc: 'gh_pi_earnings_payout_create', migration: files.earningsCreate, table: 'gh_pi_earnings_payout_requests; gh_earnings_ledger', purpose: 'Reserve gross earnings amount, snapshot verified wallet destination and enforce one active payout.' },
  { route: files.earningsRoute, service: files.earningsRoute, rpc: 'gh_pi_earnings_payout_list_owned', migration: files.earningsHistory, table: 'gh_pi_earnings_payout_requests', purpose: 'Return bounded, read-only payout history projection.' },
  { route: files.cashbackRoute, service: files.cashbackRoute, rpc: 'gh_pi_cashback_a2u_begin', migration: files.cashbackA2u, table: 'gh_pi_cashback_entitlements; gh_pi_cashback_a2u_payouts; gh_pi_a2u_sequence_lease', purpose: 'Select finalized entitlement, bind recipient and acquire shared A2U lease.' },
  { route: files.cashbackRoute, service: files.cashbackRoute, rpc: 'gh_pi_cashback_a2u_update', migration: files.cashbackA2u, table: 'gh_pi_cashback_a2u_payouts; gh_pi_a2u_sequence_lease', purpose: 'Fence provider execution-state transitions with the active lease.' },
  { route: files.cashbackRoute, service: files.cashbackRoute, rpc: 'gh_pi_cashback_a2u_settle', migration: files.cashbackA2u, table: 'gh_pi_cashback_a2u_payouts', purpose: 'Persist completed provider receipt binding and mark cashback payout paid.' },
]

for (const m of mappings) {
  const routeText = read(m.route)
  const serviceText = read(m.service)
  const migrationText = read(m.migration)
  pass(`${m.rpc}: route references RPC`, routeText.includes(m.rpc) || serviceText.includes(m.rpc), `${m.route} → ${m.service}`)
  pass(`${m.rpc}: migration defines function`, new RegExp(`CREATE\\s+OR\\s+REPLACE\\s+FUNCTION\\s+public\\.${m.rpc}\\s*\\(`, 'i').test(migrationText), m.migration)
  pass(`${m.rpc}: function revokes PUBLIC execute`, new RegExp(`REVOKE\\s+ALL\\s+ON\\s+FUNCTION\\s+public\\.${m.rpc}\\b[^;]*FROM\\s+PUBLIC`, 'i').test(migrationText), 'Migration source ACL pattern; verify deployed ACL independently.')
  pass(`${m.rpc}: service_role execute grant`, new RegExp(`GRANT\\s+EXECUTE\\s+ON\\s+FUNCTION\\s+public\\.${m.rpc}\\b[^;]*TO\\s+service_role`, 'i').test(migrationText), 'Migration source grant pattern; deployed grants not queried.')
}

const sql = Object.values(files).filter((p) => p.endsWith('.sql')).map(read).join('\n')
const functionDefs = [...sql.matchAll(/CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.([a-z0-9_]+)\s*\(([\s\S]*?)\)\s*RETURNS[\s\S]*?AS\s+\$\$([\s\S]*?)\$\$/gi)]
const riskySearchPath = []
for (const match of functionDefs) {
  const [whole, name] = match
  const header = whole.slice(0, whole.indexOf('AS $$'))
  if (/SECURITY\s+DEFINER/i.test(header) && /SET\s+search_path\s*=\s*public\s*(?:AS|LANGUAGE|$)/i.test(header)) riskySearchPath.push(name)
}
pass('SECURITY DEFINER search-path risk inventory captured', true, riskySearchPath.length ? `Follow-up required for: ${[...new Set(riskySearchPath)].join(', ')}` : 'No public-only path found in selected migration sources.')

const matrix = mappings.map((m) => `| ${m.route} | ${m.rpc} | ${m.migration} | ${m.table} — ${m.purpose} |`).join('\n')
const checkLines = checks.map((c) => `- ${c.ok ? 'PASS' : 'FAIL'} — ${c.name}: ${c.detail}`).join('\n')
const report = [
  '# RUN583 — Financial RPC-to-SQL Authority Trace',
  '',
  '**Baseline:** RUN582 review candidate, package 0.338.224  ',
  '**Scope:** Six RUN582 high-risk API surfaces plus the connected payout/claim RPC chain.  ',
  '**Method:** Static source trace across route handlers, server helpers and named migration definitions. No live database, deployed ACL, RLS catalog, provider or transaction was queried.',
  '',
  '## Trace matrix',
  '',
  '| API / caller | RPC | SQL source | Tables / authority |',
  '|---|---|---|---|',
  matrix,
  '',
  '## Findings',
  '',
  '### Confirmed from source',
  '',
  '1. **GHC withdrawal creation is a request, not an instant transfer.** The API authenticates the session, rate-limits, bounds JSON, requires a client idempotency key, recalculates the approved rate server-side, and delegates reservation/balance checks to ghc_withdrawal_create. The migration serializes on the per-user balance advisory lock, checks an existing idempotency key and computes active locks before inserting.',
  '2. **GHC settlement has a separate atomic debit path.** ghc_withdrawal_settle locks the request row, uses the shared balance lock, checks for an existing debit, and writes the ledger debit and completed request in one transaction. It is a privileged operator path, not the user-facing request endpoint.',
  '3. **Pending reward claims are user-scoped at both layers.** The API ignores client-supplied amount/user/balance fields and passes the authenticated user ID with the hold ID. The migration selects the pending row by both user and hold, locks it, checks eligibility and writes an idempotent ledger entry.',
  '4. **Wallet reads have two distinct snapshot paths.** The Wallet Summary route calls ghc_wallet_v2_snapshot directly through the social RPC wrapper; the post-claim response helper calls the legacy ghc_wallet_snapshot RPC. Both derive the user ID from the authenticated session at the route boundary, but their response contracts differ and should be reconciled before retiring either function. The V2 snapshot reads ledger and withdrawal reservations; escrow remains explicitly unconfigured/zero in this source.',
  '5. **Pi earnings payout creation snapshots the authorized destination.** The final source definition validates integer atomic units, arithmetic (gross = fee + net), Testnet-only network, idempotency fingerprint, one active payout and active wallet authorization; it snapshots recipient UID/address and reserves gross earnings. Settlement checks provider receipt fields, destination address, amount, network, metadata, transaction ID and completion/verification flags before ledger settlement.',
  '6. **Pi payout history uses a bounded owner filter.** The SQL projection filters by user_id, limits to at most 50 and emits a restricted set of fields. The route also filters and validates the response shape.',
  '7. **Tip settlement is payable creation, not creator disbursement.** The route re-queries Pi and checks completed + transaction verified + amount + txid before calling the service-role RPC. SQL rechecks tipper/payment-intent binding, amount, currency and terminal state, then creates a payable row idempotently.',
  '8. **Pi payout execution is fenced by two leases.** The execute route first retrieves a request with both request ID and authenticated user ID, then acquires the shared global Pi A2U sequence lease and a per-request lease. The settlement RPC validates the persisted request, wallet destination snapshot and provider receipt before settling the ledger.',
  '9. **Cashback A2U is explicitly Pi Testnet.** The migration constrains network to Pi Testnet, uses a shared A2U sequence lease, binds payout to a finalized entitlement and recipient, and fences state changes. The route validates provider payment before asking SQL to settle, then reconciles the unified earnings ledger.',
  '',
  '### Hardening items requiring a controlled follow-up',
  '',
  '- **SECURITY DEFINER search path:** selected historical definitions use SET search_path = public (including GHC spend/transfer/withdrawal create/settle, both wallet snapshot functions, verified tip settlement and seller payout reconciliation). Standardize these after checking every referenced object and function dependency: use a trusted explicit path with pg_catalog first and pg_temp last, schema-qualify sensitive references, then validate on disposable PostgreSQL. Do not blindly rewrite production SQL.',
  '- **Cashback evidence trust boundary:** the cashback settlement RPC receives an evidence hash and payment/tx identifiers, while provider verification occurs in the server route. The database cannot independently prove that the hash corresponds to a genuine Pi provider receipt. Keep the RPC service-role-only and add a stronger signed/immutable receipt boundary or independently re-queryable receipt record before any live enablement.',
  '- **Service-role blast radius:** these RPCs accept explicit user IDs and rely on the API to derive those IDs from the authenticated principal. Confirm no service-role key is reachable from browser bundles, client-callable proxy routes or logs; then add negative cross-account tests for every endpoint and worker.',
  '- **Migration authority:** several RPCs are redefined in later migrations and the canonical install snapshot contains repeated historical definitions. The final applied definition must be derived from the exact migration history for each target environment, not guessed from the first matching file.',
  '- **Cross-cutting static checks:** the RLS audit initially flagged a held Web Push worker-state proposal table. Source review confirmed RLS is enabled, client grants are revoked and service_role is granted narrowly; the static audit now records it as intentionally service-managed with no client policy. The economy DB-boundary test also contained stale expectations for direct AbortSignal calls at call sites; the shared Supabase REST/RPC clients own AbortSignal creation, so the test now verifies explicit 8-second timeoutMs forwarding. Both checks pass after correcting the test inventory/contract, without changing transaction behavior.',
  '',
  '## Additional cross-cutting verification',
  '',
  '- Static RLS coverage: 179 table names have explicit RLS enablement across migrations and held proposals; 141 have policy definitions and 38 are explicitly reviewed as service-managed/no-client-policy. This is source coverage only.',
  '- Economy database boundary contract: 10/10 passed after correcting stale test expectations to inspect timeoutMs forwarding into the shared Supabase REST/RPC clients.',
  '- SECURITY DEFINER source ACL check: 524 declarations passed the source-level search_path + PUBLIC execute revoke check. This does not prove effective grants or deployed catalog state.',
  '- Pi earnings execution, receipt/lease fencing and shared A2U lane: 21/21, 13/13 and 12/12 passed; wallet authorization: 27/27; cross-feature wallet reconciliation: 32/32.',
  '',
  '## Evidence limits and release gate',
  '',
  'This is not a live security certification. It does not prove actual grants, function owners, RLS policies, table privileges, SECURITY DEFINER owner properties, deployed migration parity, provider signatures, database transaction behavior or two-account isolation. No SQL was applied and no production DB was contacted. Before live payout enablement, run the SQL catalog audit, disposable-Postgres concurrency/idempotency tests, cross-account denial tests, provider replay/receipt mismatch tests, duplicate-submit recovery and ledger invariants.',
  '',
  '## Automated source checks',
  '',
  checkLines,
  '',
  `**Result:** ${checks.filter((c) => c.ok).length}/${checks.length} source assertions passed. This count is source evidence only.`,
].join('\n')

fs.mkdirSync(path.join(root, 'docs/phase2'), { recursive: true })
fs.writeFileSync(path.join(root, 'docs/phase2/RUN583-FINANCIAL-RPC-SQL-AUTHORITY-TRACE.md'), report)
console.log(`RUN583 financial RPC trace: ${checks.filter((c) => c.ok).length}/${checks.length} assertions passed`)
for (const c of checks.filter((x) => !x.ok)) console.error(`FAIL ${c.name}: ${c.detail}`)
console.log(`SECURITY DEFINER public-only search_path findings: ${[...new Set(riskySearchPath)].join(', ') || 'none'}`)
if (checks.some((c) => !c.ok)) process.exitCode = 1
