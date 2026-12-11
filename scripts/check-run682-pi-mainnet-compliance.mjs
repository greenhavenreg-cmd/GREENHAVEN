#!/usr/bin/env node
/**
 * RUN682 Pi Mainnet source-compliance audit.
 * Separate from prebuild so listing blockers remain explicit and actionable.
 */
import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const runtime = read('lib/pi-runtime.ts')
const authRoute = read('app/api/auth/pi/route.ts')
const authServer = read('lib/server/economy/auth.ts')
const paymentApi = read('lib/server/payments/pi-api.ts')
const incomplete = read('lib/pi-incomplete-payment.ts')
const mainnetGuard = read('scripts/check-run671-mainnet-profile.mjs')
const marketplaceApi = read('app/api/marketplace/listings/route.ts')
const marketplacePayApi = read('app/api/marketplace/orders/[orderId]/pay/route.ts')
const transferApi = read('app/api/economy/transfers/route.ts')
const marketplaceUi = read('components/ghc/marketplace-screen.tsx')
const spendRpc = read('lib/server/economy/execute-spend-rpc.ts')
const transfers = read('app/api/economy/transfers/route.ts')
const transferRequests = read('app/api/economy/transfer-requests/route.ts')
const listings = read('app/api/marketplace/listings/route.ts')
const orders = read('app/api/marketplace/orders/route.ts')
const orderPay = read('app/api/marketplace/orders/[orderId]/pay/route.ts')
const membership = read('app/api/membership/activate/route.ts')
const utility = read('app/api/economy/utility/route.ts')
const payouts = read('app/api/marketplace/payouts/route.ts')
const pass = [], blockers = [], manual = []
const check = (label, ok) => (ok ? pass : blockers).push(label)

check('Official Pi SDK initialization resolves sandbox mode from environment/host', /Pi\.init/.test(runtime) && /resolvePiSandbox/.test(runtime) && /PI_NETWORK_CONFIG\.SDK_URL/.test(runtime))
check('Pi authentication requires UID and access token', /PI_AUTH_RESULT_MISSING_UID/.test(runtime) && /PI_AUTH_RESULT_MISSING_TOKEN/.test(runtime))
check('Backend verifies Pi token before durable identity/session work', /verifyPiAccessTokenDetailed\(accessToken\)/.test(authRoute) && /findOrCreateFromVerifiedPi/.test(authRoute) && /createSession/.test(authRoute))
check('Pi token is verified against official Platform /v2/me with Bearer authorization', /env\.piPlatformApiUrl/.test(authServer) && /\/v2\/me/.test(authServer) && /Authorization:\s*`Bearer \$\{accessToken\}`/.test(authServer))
check('U2A approve and complete are server-side Platform API calls', /api\.minepi\.com\/v2/.test(paymentApi) && /\/approve/.test(paymentApi) && /\/complete/.test(paymentApi) && /Authorization:\s*`Key \$\{apiKey\}`/.test(paymentApi))
check('Incomplete Pi payments use the SDK recovery callback', /onIncompletePaymentFound/.test(runtime) && /recoverIncompletePayment/.test(incomplete))
check('Mainnet profile keeps A2U and withdrawal execution fail-closed', /PI_NETWORK.*mainnet/.test(mainnetGuard) && ['PI_A2U_ENABLED=0','PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0','GHC_WITHDRAWALS_ENABLED=false'].every((flag) => mainnetGuard.includes(flag)) && /fail-closed/.test(mainnetGuard))

if (/GHC/.test(marketplaceApi) && /GHC/.test(marketplacePayApi) && /GHC/.test(marketplaceUi) && /GHC/.test(transferApi)) {
  blockers.push('GHC remains a spendable/transferable Mainnet-capable transaction rail; obtain written Pi exemption or implement server-enforced Mainnet Pi-only transactions')
}
check('Canonical GHC spend RPC blocks GHC debits when Pi-only mode is enabled', /isPiOnlyCommerceEnabled/.test(spendRpc))
check('GHC peer transfers and transfer requests are blocked in Pi-only mode', /isPiOnlyCommerceEnabled/.test(transfers) && /isPiOnlyCommerceEnabled/.test(transferRequests))
check('Marketplace listing create and public browse enforce Pi-only currency', /isPiOnlyCommerceEnabled/.test(listings))
check('Marketplace order creation and payment enforce Pi-only currency', /isPiOnlyCommerceEnabled/.test(orders) && /isPiOnlyCommerceEnabled/.test(orderPay))
check('GHC membership and utility spend are blocked in Pi-only mode', /isPiOnlyCommerceEnabled/.test(membership) && /isPiOnlyCommerceEnabled/.test(utility))
check('Seller payout intake enforces Pi-only currency', /isPiOnlyCommerceEnabled/.test(payouts))
manual.push('Developer Portal: verify separate Mainnet app, App Configuration, KYC, HTTPS domain and validation-key continuity')
manual.push('Developer Portal: verify Mainnet API key, connected app wallet, Incoming Multisig approval and any Outgoing Wallet approval')
manual.push('Pi Browser: complete real Mainnet U2A, receipt/entitlement verification, incomplete-payment recovery, two-account and mobile acceptance')
manual.push('Privacy/redirects: review profile-field necessity, privacy notice, WhatsApp/Facebook actions and user-supplied external links')
manual.push('Trademark: visually review the complete logo, screenshots and legacy colors; Atlas accent review alone is not full brand approval')

for (const item of pass) console.log(`PASS ${item}`)
for (const item of blockers) console.log(`BLOCKER ${item}`)
for (const item of manual) console.log(`MANUAL ${item}`)
console.log(`RUN682 Pi Mainnet source audit: ${pass.length} PASS, ${blockers.length} BLOCKER, ${manual.length} MANUAL`)
if (blockers.length) process.exitCode = 2
