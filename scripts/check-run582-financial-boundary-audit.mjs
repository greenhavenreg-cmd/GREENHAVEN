#!/usr/bin/env node
/** RUN582: enforce source-level guardrails on the highest-risk wallet/payment handlers. */
import fs from 'node:fs'

const cases = [
  {
    name: 'GHC withdrawal request', file: 'app/api/economy/withdrawals/route.ts',
    required: [
      ['session identity', /resolveAuthenticatedUser\(request\.headers\)/],
      ['fail-closed durable rate limit', /checkDurableRateLimit[\s\S]{0,180}onUnavailable:\s*"deny"/],
      ['bounded request body', /readBoundedJson\(request,\s*8\s*\*\s*1024\)/],
      ['client idempotency key', /idempotencyKey[\s\S]{0,240}IDEMPOTENCY_KEY_REQUIRED/],
      ['server-owned user binding', /userId:\s*auth\.userId/],
      ['withdrawal feature kill switch', /areGhcPiWithdrawalsEnabled\(\)/],
    ],
  },
  {
    name: 'Pi earnings payout request', file: 'app/api/economy/earnings/withdrawals/route.ts',
    required: [
      ['session identity', /resolveAuthenticatedUser\(request\.headers\)/],
      ['fail-closed durable rate limit', /checkDurableRateLimit[\s\S]{0,180}onUnavailable:\s*"deny"/],
      ['bounded request body', /readBoundedJson\(request,\s*8\s*\*\s*1024\)/],
      ['server-side PIN proof', /checkPinProof\(auth\.userId,\s*key,\s*body\.pinProof\)/],
      ['wallet payout authorization', /assertPayoutWalletAuthorization\(/],
      ['testnet-only payout gate with explicit request and execution flags', /a2uTestnetGate\(resolvePiSandbox\(\),\s*\[\s*"PI_A2U_ENABLED"[\s\S]*?"PI_EARNINGS_PAYOUT_EXECUTION_ENABLED"\s*\]\)/],
      ['stable idempotency key', /idempotencyKey/],
    ],
  },
  {
    name: 'Pending reward claim', file: 'app/api/economy/rewards/claim/route.ts',
    required: [
      ['session identity', /resolveAuthenticatedUser\(request\.headers\)/],
      ['fail-closed durable rate limit', /checkDurableRateLimit[\s\S]{0,180}onUnavailable:\s*"deny"/],
      ['bounded request body', /readBoundedText\(request,\s*MAX_REWARD_CLAIM_BODY_BYTES\)/],
      ['client amount ignored', /void body\.amount/],
      ['user identity server-derived', /userId:\s*auth\.userId/],
    ],
  },
  {
    name: 'Pi payment completion', file: 'app/api/payments/complete/route.ts',
    required: [
      ['session identity', /resolveAuthenticatedUser\(request\.headers\)/],
      ['fail-closed durable rate limit', /checkDurableRateLimit[\s\S]{0,180}onUnavailable:\s*"deny"/],
      ['bounded request body', /readBoundedJson\(request,\s*8\s*\*\s*1024\)/],
      ['intent ownership check', /intent\.userId\s*!==\s*auth\.userId/],
      ['provider-side payment verification', /piGetPayment\(/],
      ['actor-bound state transition', /actor:\s*auth\.userId/],
    ],
  },
  {
    name: 'Wallet summary', file: 'app/api/economy/wallet/summary/route.ts',
    required: [
      ['session identity', /resolveAuthenticatedUser\(request\.headers\)/],
      ['fail-closed durable rate limit', /checkDurableRateLimit[\s\S]{0,180}onUnavailable:\s*"deny"/],
      ['server ledger snapshot RPC', /socialRpc\("ghc_wallet_v2_snapshot"/],
      ['authenticated user ID passed to snapshot', /p_user_id:\s*auth\.userId/],
      ['no-store response policy', /Cache-Control.*no-store/],
    ],
  },
  {
    name: 'Pi cashback claim', file: 'app/api/economy/rewards/pi-cashback/claim/route.ts',
    required: [
      ['session identity', /resolveAuthenticatedUser\(request\.headers\)/],
      ['fail-closed durable rate limit', /checkDurableRateLimit[\s\S]{0,180}onUnavailable:\s*"deny"/],
      ['wallet payout authorization', /assertPayoutWalletAuthorization\(/],
      ['user-bound database RPC', /p_user_id:\s*auth\.userId/],
      ['idempotent settlement handling', /idempotent:\s*true|duplicate/],
    ],
  },
]

let passed = 0
const report = ['# RUN582 — Financial API Boundary Audit', '', '**Baseline:** shared source release / `gh-connect@0.338.271` (RUN690).', '**Scope:** six high-risk wallet, withdrawal, reward and payment handlers.', '**Method:** source-level contract assertions. This is not a penetration test, SQL/RLS audit, provider sandbox test, or proof of deployed configuration.', '', '| Handler | Guardrail | Result |', '|---|---|---|']
for (const item of cases) {
  if (!fs.existsSync(item.file)) {
    report.push(`| ${item.name} | Source file exists | FAIL |`)
    console.error(`FAIL ${item.name}: missing ${item.file}`)
    continue
  }
  const source = fs.readFileSync(item.file, 'utf8')
  for (const [label, pattern] of item.required) {
    const ok = pattern.test(source)
    report.push(`| ${item.name} | ${label} | ${ok ? 'PASS' : 'REVIEW REQUIRED'} |`)
    if (ok) passed++
    else console.error(`REVIEW REQUIRED ${item.name}: ${label}`)
  }
}
const total = cases.reduce((n, item) => n + item.required.length, 0)
report.push('', `**Guardrails present:** ${passed}/${total}.`, '', '## Interpretation', '', '- PASS means the expected source-level control marker is present in the inspected handler.', '- A missing marker is a manual-review item, not automatic proof of vulnerability.', '- This audit does not inspect the implementation internals of shared auth, rate-limit, PIN, wallet-authorization, provider, or RPC helpers.', '- Database function bodies, RLS policies, grants, service-role exposure, migration deployment state, and real payment lifecycle behavior require separate inspection and integration tests.', '')
fs.mkdirSync('docs/phase2', { recursive: true })
fs.writeFileSync('docs/phase2/RUN582-FINANCIAL-API-BOUNDARY-AUDIT.md', report.join('\n'))
console.log(`RUN582 financial API boundary audit: ${passed}/${total} guardrails present across ${cases.length} handlers.`)
if (passed !== total) process.exitCode = 1
