#!/usr/bin/env node
/** RUN697: reject active Testnet-only settings in production deployment environments. */
const env = process.env
const truthy = (value) => /^(1|true|yes|on)$/i.test(String(value ?? '').trim())
const production = env.VERCEL_ENV === 'production' || env.GHC_ENV === 'production' || env.GHC_DEPLOYMENT_PROFILE === 'mainnet'
const violations = []
if (production) {
  for (const key of ['PI_A2U_TESTNET_ONLY', 'GHC_TESTNET_UNLOCK', 'NEXT_PUBLIC_GHC_TESTNET_UNLOCK', 'NEXT_PUBLIC_PI_SANDBOX', 'PI_A2U_MAINNET_APPROVED', 'PI_A2U_OUTGOING_WALLET_APPROVED', 'PI_A2U_ENABLED', 'PI_EARNINGS_PAYOUT_REQUESTS_ENABLED', 'PI_EARNINGS_PAYOUT_EXECUTION_ENABLED', 'PI_EARNINGS_AUTO_EXECUTE', 'PI_EARNINGS_ADAPTERS_ENABLED', 'GHC_WITHDRAWALS_ENABLED', 'GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED', 'PAYSTACK_TRANSFERS_ENABLED', 'PAYSTACK_LIVE_TRANSFERS_APPROVED']) {
    if (truthy(env[key])) violations.push(`${key} must be disabled in production`)
  }
  for (const key of ['PI_NETWORK', 'NEXT_PUBLIC_PI_NETWORK']) {
    if (String(env[key] ?? '').trim().toLowerCase() === 'testnet') violations.push(`${key} must not select Testnet in production`)
  }
  if (String(env.PI_ENV ?? '').trim().toLowerCase() === 'sandbox') violations.push('PI_ENV must not select sandbox in production')
  if (env.GHC_ENV && env.GHC_ENV !== 'production') violations.push('GHC_ENV must equal production for a production deployment')
}
if (violations.length) {
  console.error('[RUN697] Production environment purity check failed:')
  for (const item of violations) console.error(`- ${item}`)
  console.error('[RUN697] Remove the conflicting Vercel Production variables and redeploy; keep Mainnet wallet, payout, transfer and approval rails disabled until separately approved.')
  process.exit(1)
}
console.log(`[RUN697] Production environment purity: PASS (${production ? 'production target checked' : 'non-production/local target'})`)
