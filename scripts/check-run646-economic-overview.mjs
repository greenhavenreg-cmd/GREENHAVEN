import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const route = read('app/api/economy/overview/route.ts')
const earnings = read('lib/server/earnings/unified-ledger.ts')
const referral = read('lib/server/referral/referral-service.ts')
const bonus = read('lib/server/earnings/registration-bonus.ts')
const commission = read('lib/server/marketplace/commission.ts')
const panel = read('components/ghc/economic-overview-panel.tsx')
const wallet = read('features/wallet/wallet-screen.tsx')
const checks = [
 ['overview requires authenticated account', route.includes('resolveAuthenticatedUser') && route.includes('AUTH_REQUIRED')],
 ['overview is dynamic and private no-store', route.includes('dynamic = "force-dynamic"') && route.includes('private, no-store')],
 ['overview uses durable fail-closed rate limit', route.includes('checkDurableRateLimit') && route.includes('onUnavailable: "deny"')],
 ['referral status is sourced from referral service', route.includes('getReferralStatus(auth.userId)') && referral.includes('ghc_referral_summary')],
 ['registration bonus status is server sourced', route.includes('getRegistrationBonusStatus(auth.userId)') && bonus.includes('getRegistrationBonusPolicyStatus')],
 ['PI earnings statement is authoritative', route.includes('getEarningsStatement(auth.userId, rowLimit)') && earnings.includes('gh_earnings_statement')],
 ['PI payout readiness uses authoritative ledger', route.includes('getWithdrawableBalance(auth.userId)') && earnings.includes('gh_earnings_withdrawable')],
 ['marketplace fee policy is canonical', route.includes('commissionPolicyPublic()') && commission.includes('CANONICAL_PLATFORM_FEE_BPS = 500')],
 ['independent sources are isolated with allSettled', route.includes('Promise.allSettled')],
 ['source outage is not converted to zero', route.includes('status: "unavailable"') && route.includes('SOURCE_UNAVAILABLE')],
 ['partial completeness is explicit', route.includes('completeness: unavailable === 0 ? "complete"')],
 ['GHC and PI balances are explicitly separate', route.includes('balancesAreSeparate: true')],
 ['overview does not mutate financial ledgers', !route.includes('claimRegistrationBonus(') && !route.includes('postEarningsCredit(')],
 ['statement limit is bounded', route.includes('Math.min(50, Math.max(1')],
 ['rate limit key is account scoped', route.includes('economy-overview:${auth.userId}')],
 ['response exposes ledger authority boundaries', route.includes('Each source retains its own database ledger')],
 ['listing fees direct to server quote endpoint', route.includes('/api/marketplace/listing-fee')],
 ['no client-supplied economic amount is accepted', !route.includes('request.json()')],
 ['no payout execution flag is enabled', !route.includes('PI_EARNINGS_PAYOUT_EXECUTION_ENABLED')],
 ['no mainnet switch is introduced', !route.includes('MAINNET')],
 ['wallet insights imports economic overview panel', wallet.includes('EconomicOverviewPanel')],
 ['wallet insights renders economic overview panel', wallet.includes('<EconomicOverviewPanel />')],
 ['panel fetches authenticated overview without caching', panel.includes('/api/economy/overview?limit=20') && panel.includes('cache: "no-store"')],
 ['panel exposes referral reward states', panel.includes('blockedRewardCount') && panel.includes('pendingRewardGhc')],
 ['panel exposes registration bonus eligibility', panel.includes('claimable ? "Eligible to claim"')],
 ['panel exposes separate PI earning buckets', panel.includes('balances?.available') && panel.includes('balances?.reserved')],
 ['panel exposes payout readiness without initiating payout', panel.includes('p.eligible ? "Eligible"') && !panel.includes('/withdrawals/process')],
 ['panel provides manual refresh and aborts stale reads', panel.includes('AbortController') && panel.includes('Refresh economic overview')],
 ['panel labels partial data instead of fabricating zeros', panel.includes('unavailable records are not shown as zero')],
]
for (const [name, ok] of checks) { assert.ok(ok, name); console.log(`PASS ${name}`) }
console.log(`RUN646 economic overview: ${checks.length}/${checks.length} checks passed`)
