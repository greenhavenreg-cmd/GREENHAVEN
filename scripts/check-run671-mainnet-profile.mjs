#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const mainnet = read('config/mainnet.env.example')
const rootEnv = read('.env.example')
const staleHoldRoute = read('app/api/economy/maintenance/release-stale-holds/route.ts')
const withdrawalsHealth = read('lib/server/health/withdrawals-health.ts')
const piOnlyServer = read('lib/server/economy/pi-only-commerce.ts')
const piOnlyClient = read('lib/client/pi-only-commerce.ts')
const walletAuthorizationRoute = read('app/api/identity/wallet-authorization/route.ts')
const withdrawableRoute = read('app/api/economy/earnings/withdrawable/route.ts')
const identityMeRoute = read('app/api/identity/me/route.ts')
const csv = read('supabase/MAINNET-MIGRATION-REVIEW-RUN676-2026-12-11.csv')
const checks = []
const check = (name, ok) => {
  checks.push({ name, ok: Boolean(ok) })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`)
}
const value = (key) => {
  const match = mainnet.match(new RegExp(`^${key}=(.*)$`, 'm'))
  return match ? match[1].trim() : null
}
check('Mainnet profile points to the exact dedicated Supabase project', value('SUPABASE_URL') === 'https://zvxymzwahfafeuyxvpzz.supabase.co' && value('NEXT_PUBLIC_SUPABASE_URL') === 'https://zvxymzwahfafeuyxvpzz.supabase.co')
check('Mainnet Pi network identity is explicit', value('PI_NETWORK') === 'mainnet' && value('NEXT_PUBLIC_PI_SANDBOX') === 'false' && value('PI_ENV') === 'production' && value('GHC_ENV') === 'production')
check('Mainnet fee rails are explicitly Pi-only in server and client configuration', value('GHC_PI_ONLY_COMMERCE') === '1' && value('NEXT_PUBLIC_GHC_PI_ONLY_COMMERCE') === '1' && value('NEXT_PUBLIC_PI_NETWORK') === 'mainnet')
check('Pi A2U remains Testnet-only until explicit Mainnet and outgoing-wallet approvals exist', value('PI_A2U_TESTNET_ONLY') === 'true' && value('PI_A2U_MAINNET_APPROVED') === '0' && value('PI_A2U_OUTGOING_WALLET_APPROVED') === '0')
check('Production in-memory session mode is explicitly disabled', value('GHC_SERVER_MEMORY') === '0' && value('GHC_ALLOW_DEV_AUTH') === 'false')
check('Pi platform API points to Mainnet', value('PI_PLATFORM_API_URL') === 'https://api.minepi.com')
check('Mainnet server and client commerce guards default to Pi-only', piOnlyServer.includes('GHC_PI_ONLY_COMMERCE ?? "1"') && piOnlyClient.includes('NEXT_PUBLIC_GHC_PI_ONLY_COMMERCE ?? "1"'))
check('Mainnet stale-hold cron exits before financial RPCs', staleHoldRoute.indexOf('MAINNET_FINANCIAL_EXECUTION_DISABLED') < staleHoldRoute.indexOf('gh_financial_release_stale_holds') && staleHoldRoute.includes('PI_NETWORK'))
check('Mainnet wallet-authorization health probes are explicitly skipped', (withdrawalsHealth.match(/MAINNET_PAYOUTS_DISABLED/g) || []).length === 2 && withdrawalsHealth.includes('No Testnet-only wallet-authorization RPC was called.'))
check('Mainnet identity and wallet authorization endpoints skip disabled payout RPCs', walletAuthorizationRoute.includes('MAINNET_OUTGOING_WALLET_NOT_APPROVED') && withdrawableRoute.includes('MAINNET_OUTGOING_WALLET_NOT_APPROVED') && identityMeRoute.includes('mainnetPayoutsDisabled') && walletAuthorizationRoute.includes('No wallet-authorization RPC was called.'))
check('Private media bucket name is canonical', value('GH_MEDIA_BUCKET') === 'gh-media')
check('All payout, withdrawal, reward and settlement execution flags remain fail-closed', [
  'PI_A2U_ENABLED=0',
  'PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0',
  'PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0',
  'PI_EARNINGS_AUTO_EXECUTE=false',
  'PI_EARNINGS_ADAPTERS_ENABLED=0',
  'GHC_WITHDRAWALS_ENABLED=false',
  'GHC_BUY_WITH_PI_ENABLED=false',
  'GHC_ACTIVITY_REWARDS_ENABLED=0',
  'GHC_REFERRAL_SETTLEMENT_ENABLED=0',
  'GHC_REGISTRATION_BONUS_ENABLED=0',
  'GHC_CURATION_REDISTRIBUTE_ENABLED=0',
  'GHC_TIPS_ENABLED=false',
  'GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED=false',
  'PAYSTACK_TRANSFERS_ENABLED=false',
  'PAYSTACK_LIVE_TRANSFERS_APPROVED=false',
].every((entry) => mainnet.split(/\r?\n/).includes(entry)))
check('Mainnet Pi client ID and privileged credentials are placeholders only', [
  'NEXT_PUBLIC_PI_CLIENT_ID=',
  'SUPABASE_SERVICE_ROLE_KEY=',
  'PI_API_KEY=',
  'PI_SERVER_API_KEY=',
  'PI_WALLET_PRIVATE_SEED=',
  'PI_EARNINGS_EXECUTOR_KEY=',
  'CRON_SECRET=',
  'GH_PIN_PROOF_SECRET=',
].every((entry) => mainnet.split(/\r?\n/).includes(entry)))
check('Root .env.example remains Testnet-sandbox and fail-closed', /^PI_NETWORK=testnet$/m.test(rootEnv) && /^NEXT_PUBLIC_PI_SANDBOX=true$/m.test(rootEnv))
const csvRows = csv.trim().split(/\r?\n/)
check('Mainnet migration review overlay covers all 277 canonical migrations', csvRows.length === 278)
check('RUN679 Mainnet-only migration is marked applied and excluded from Testnet replay', /^20261211215020_run679_mainnet_policy_index_cleanup.sql,REVIEW_REQUIRED,APPLIED_MAINNET_DO_NOT_REPLAY,/m.test(csv) && read('scripts/generate-migration-inventory.mjs').includes('APPLIED_MAINNET_DO_NOT_REPLAY_TESTNET'))
check('Applied Mainnet auth migrations are marked no-replay in the RUN676 overlay', [
  '20261211030857_gh_auth_control_plane_durable.sql',
  '20261211164113_gh_auth_control_plane_schema_alignment.sql',
].every((filename) => new RegExp(`^${filename},REVIEW_REQUIRED,APPLIED_MAINNET_DO_NOT_REPLAY,`, 'm').test(csv)))
check('Known Testnet-only migrations are explicitly excluded from Mainnet', [
  '20261022010070_ghpv_calibration_bounds.sql',
  '20261022010099_ENSURE_social_engagement_rpcs.sql',
  '20261030010004_pi_earnings_payout_execution_worker.sql',
  '20261030010005_pi_earnings_payout_worker_lease_heartbeat.sql',
  '20261118194252_testnet_a2u_network_fence.sql',
  '20261125130000_run397_testnet_registration_bonus_100_pi.sql',
  '20261022010113_pi_a2u_sdk_execution_orchestration.sql',
  '20261029010004_pi_cashback_testnet_a2u_payouts.sql',
  '20261125150000_run405_registration_backfill_account_discovery.sql',
].every((filename) => new RegExp(`^${filename},[^,]+,EXCLUDE_FROM_MAINNET_CANDIDATE,`, 'm').test(csv)))
const failed = checks.filter((item) => !item.ok)
console.log(`\\nRUN676 Mainnet profile guard: ${checks.length - failed.length}/${checks.length} passed`)
if (failed.length) process.exit(1)
