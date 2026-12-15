#!/usr/bin/env node
/** Strict, read-only preflight for a configured Testnet Preview deployment. */
import assert from 'node:assert/strict'

const env = process.env
const checks = []
const add = (label, ok, detail = '') => checks.push({ label, ok: Boolean(ok), detail })
const required = (key) => typeof env[key] === 'string' && env[key].trim().length > 0
const supabaseRef = (value) => {
  try { return new URL(value).hostname.split('.')[0] } catch { return '' }
}

add('Deployment profile is Testnet', env.GH_DEPLOYMENT_PROFILE === 'testnet' && env.NEXT_PUBLIC_GH_DEPLOYMENT_PROFILE === 'testnet')
add('GHC runtime is explicitly Testnet', env.GHC_ENV === 'testnet' && env.GHC_TESTNET_UNLOCK === '1')
add('Pi network is Testnet', env.PI_NETWORK === 'testnet')
add('Public Pi network is Testnet', env.NEXT_PUBLIC_GH_PI_NETWORK === 'testnet' || env.NEXT_PUBLIC_PI_NETWORK === 'testnet')
add('Pi SDK sandbox is enabled', env.NEXT_PUBLIC_PI_SANDBOX === 'true')
add('Vercel target is Preview', env.VERCEL_ENV === 'preview')
add('Supabase URL is configured', required('SUPABASE_URL'))
add('Public Supabase URL is configured', required('NEXT_PUBLIC_SUPABASE_URL'))
add('Both Supabase URLs point to the recorded Testnet project', supabaseRef(env.SUPABASE_URL) === 'jhlsjnmfpakvibuuoygx' && supabaseRef(env.NEXT_PUBLIC_SUPABASE_URL) === 'jhlsjnmfpakvibuuoygx')
add('Supabase service role credential is configured server-side', required('SUPABASE_SERVICE_ROLE_KEY'))
add('Pi Testnet app client ID is configured', required('NEXT_PUBLIC_PI_CLIENT_ID'))
add('Public Pi SDK network identity is Testnet', env.NEXT_PUBLIC_GH_PI_NETWORK === 'testnet' || env.NEXT_PUBLIC_PI_NETWORK === 'testnet')
add('Pi Platform API credential is configured', required('PI_API_KEY') || required('PI_SERVER_API_KEY'))
add('A2U executor key meets the minimum secret length', required('PI_EARNINGS_EXECUTOR_KEY') && Buffer.byteLength(env.PI_EARNINGS_EXECUTOR_KEY, 'utf8') >= 32)
add('Testnet Pi payout wallet seed is configured with the expected format', required('PI_WALLET_PRIVATE_SEED') && /^S[A-Z2-7]{55}$/.test(env.PI_WALLET_PRIVATE_SEED))
add('PIN proof secret meets the minimum secret length', required('GH_PIN_PROOF_SECRET') && Buffer.byteLength(env.GH_PIN_PROOF_SECRET, 'utf8') >= 32)
add('Testnet A2U remains Testnet-scoped and disabled', env.PI_A2U_TESTNET_ONLY === 'true' && env.PI_A2U_ENABLED === 'false')
add('Pi earnings payout requests and execution remain disabled', env.PI_EARNINGS_PAYOUT_REQUESTS_ENABLED === 'false' && env.PI_EARNINGS_PAYOUT_EXECUTION_ENABLED === 'false' && env.PI_EARNINGS_AUTO_EXECUTE === 'false')
add('Automatic payout execution is disabled', env.PI_EARNINGS_AUTO_EXECUTE === 'false')
add('GHC commercial exchange remains disabled', env.GHC_PI_ONLY_COMMERCE === '1' && env.GHC_BUY_WITH_PI_ENABLED === 'false' && env.GHC_TIPS_ENABLED === 'false')
add('GHC withdrawal and seller payout rails remain disabled', env.GHC_WITHDRAWALS_ENABLED === 'false' && env.GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED === 'false')
add('GHC Curation, activity and registration rewards are enabled', env.GHC_CURATION_REDISTRIBUTE_ENABLED === '1' && env.GHC_ACTIVITY_REWARDS_ENABLED === '1' && env.GHC_REGISTRATION_BONUS_ENABLED === '1')
add('GHC membership utility is enabled for Testnet', env.GHC_MEMBERSHIP_UPGRADES_ENABLED === 'true')
add('Referral settlement is enabled for Testnet', env.GHC_REFERRAL_SETTLEMENT_ENABLED === '1')
add('Paystack and live fiat transfers are disabled', env.PAYSTACK_TRANSFERS_ENABLED === 'false' && env.PAYSTACK_LIVE_TRANSFERS_APPROVED === 'false')
add('GHC registration bonus campaign is enabled', env.GHC_REGISTRATION_BONUS_ENABLED === '1')
add('No live Paystack credential is present', !required('PAYSTACK_SECRET_KEY') || env.PAYSTACK_SECRET_KEY.startsWith('sk_test_'))
add('No Mainnet Supabase project reference is configured', supabaseRef(env.SUPABASE_URL) !== 'zvxymzwahfafeuyxvpzz')
add('Public environment does not expose server-only credentials', ['NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY','NEXT_PUBLIC_PI_API_KEY','NEXT_PUBLIC_PI_SERVER_API_KEY','NEXT_PUBLIC_PI_EARNINGS_EXECUTOR_KEY','NEXT_PUBLIC_PI_WALLET_PRIVATE_SEED','NEXT_PUBLIC_GH_PIN_PROOF_SECRET'].every((key) => !required(key)))
add('Public application URL is HTTPS', (() => { try { return new URL(env.NEXT_PUBLIC_APP_URL || env.NEXT_PUBLIC_SITE_URL || '').protocol === 'https:' } catch { return false } })())

for (const item of checks) console.log(`${item.ok ? 'PASS' : 'FAIL'} ${item.label}${item.detail ? ` — ${item.detail}` : ''}`)
const failed = checks.filter((item) => !item.ok)
console.log(`Testnet deployment preflight: ${checks.length - failed.length}/${checks.length} passed.`)
if (failed.length) {
  console.error('Do not deploy: configure the dedicated Testnet Preview environment and rerun this preflight.')
  process.exit(1)
}
console.log('Preflight is read-only. It does not deploy, mutate Supabase, or initiate payments.')
