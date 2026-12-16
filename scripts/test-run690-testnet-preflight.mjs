#!/usr/bin/env node
/** Exercise the strict Testnet preflight with synthetic, non-secret values. */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

const valid = {
  GH_DEPLOYMENT_PROFILE: 'testnet',
  NEXT_PUBLIC_GH_DEPLOYMENT_PROFILE: 'testnet',
  GHC_ENV: 'testnet',
  GHC_TESTNET_UNLOCK: '1',
  PI_NETWORK: 'testnet',
  NEXT_PUBLIC_GH_PI_NETWORK: 'testnet',
  NEXT_PUBLIC_PI_SANDBOX: 'true',
  VERCEL_ENV: 'preview',
  SUPABASE_URL: 'https://jhlsjnmfpakvibuuoygx.supabase.co',
  NEXT_PUBLIC_SUPABASE_URL: 'https://jhlsjnmfpakvibuuoygx.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'synthetic-test-secret-not-a-real-key',
  NEXT_PUBLIC_PI_CLIENT_ID: 'synthetic-testnet-app-id',
  PI_API_KEY: 'synthetic-testnet-api-key',
  PI_EARNINGS_EXECUTOR_KEY: 'synthetic-executor-key-12345678901234567890',
  PI_WALLET_PRIVATE_SEED: 'S' + 'A'.repeat(55),
  GH_PIN_PROOF_SECRET: 'synthetic-pin-proof-secret-12345678901234567890',
  PI_A2U_TESTNET_ONLY: 'true',
  PI_A2U_ENABLED: 'false',
  PI_EARNINGS_PAYOUT_REQUESTS_ENABLED: 'false',
  PI_EARNINGS_PAYOUT_EXECUTION_ENABLED: 'false',
  PI_EARNINGS_AUTO_EXECUTE: 'false',
  GHC_PI_ONLY_COMMERCE: '1',
  GHC_BUY_WITH_PI_ENABLED: 'false',
  GHC_TIPS_ENABLED: 'false',
  GHC_WITHDRAWALS_ENABLED: 'false',
  GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED: 'false',
  GHC_CURATION_REDISTRIBUTE_ENABLED: '1',
  GHC_ACTIVITY_REWARDS_ENABLED: '1',
  GHC_REGISTRATION_BONUS_ENABLED: '1',
  GHC_MEMBERSHIP_UPGRADES_ENABLED: 'true',
  GHC_REFERRAL_SETTLEMENT_ENABLED: '1',
  GHC_REGISTRATION_BONUS_ENABLED: '1',
  PAYSTACK_TRANSFERS_ENABLED: 'false',
  PAYSTACK_LIVE_TRANSFERS_APPROVED: 'false',
  NEXT_PUBLIC_APP_URL: 'https://greenhaven-testnet.example',
}
const run = (overrides = {}) => spawnSync(process.execPath, ['scripts/preflight-testnet-deployment.mjs'], {
  encoding: 'utf8',
  env: { ...valid, ...overrides },
})

const accepted = run()
assert.equal(accepted.status, 0, `valid synthetic Testnet environment should pass:\n${accepted.stdout}\n${accepted.stderr}`)
assert.match(accepted.stdout, /Testnet deployment preflight: 28\/28 passed\./)
assert.match(accepted.stdout, /Preflight is read-only/)

const wrongNetwork = run({ PI_NETWORK: 'mainnet' })
assert.notEqual(wrongNetwork.status, 0, 'Mainnet network must be rejected by Testnet preflight')
assert.match(wrongNetwork.stdout, /FAIL Pi network is Testnet/)

const wrongDatabase = run({ SUPABASE_URL: 'https://zvxymzwahfafeuyxvpzz.supabase.co' })
assert.notEqual(wrongDatabase.status, 0, 'Mainnet database must be rejected by Testnet preflight')
assert.match(wrongDatabase.stdout, /FAIL Both Supabase URLs point to the recorded Testnet project/)

const exposedSecret = run({ NEXT_PUBLIC_PI_EARNINGS_EXECUTOR_KEY: 'must-not-be-public' })
assert.notEqual(exposedSecret.status, 0, 'public server-only secrets must be rejected')
assert.match(exposedSecret.stdout, /FAIL Public environment does not expose server-only credentials/)

const missingPayoutCredentials = run({ PI_WALLET_PRIVATE_SEED: '', PI_EARNINGS_EXECUTOR_KEY: '' })
assert.equal(missingPayoutCredentials.status, 0, 'disabled outbound payouts must not require payout wallet or executor credentials')

const enabledA2u = run({ PI_A2U_ENABLED: 'true' })
assert.notEqual(enabledA2u.status, 0, 'outbound Testnet A2U must remain disabled')
assert.match(enabledA2u.stdout, /FAIL Testnet A2U outbound transfers remain disabled/)

const enabledPayoutRequests = run({ PI_EARNINGS_PAYOUT_REQUESTS_ENABLED: 'true' })
assert.notEqual(enabledPayoutRequests.status, 0, 'Testnet payout requests must remain disabled')
assert.match(enabledPayoutRequests.stdout, /FAIL Pi earnings payout requests and execution remain disabled/)

console.log('RUN690 Testnet preflight tests: PASS (valid disabled-payout environment + wrong network + wrong database + public-secret exposure + optional payout credentials + rejected outbound payout enablement)')
