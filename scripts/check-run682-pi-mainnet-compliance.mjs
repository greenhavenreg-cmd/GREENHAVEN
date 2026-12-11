#!/usr/bin/env node
/**
 * RUN682 Pi Mainnet source-compliance audit.
 * This is deliberately separate from prebuild: it reports ecosystem-listing
 * blockers and portal-only checks without disguising a policy decision as a
 * compile failure or mutating production configuration.
 */
import assert from 'node:assert/strict'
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
const supportUi = read('components/ghc/settings.tsx')
const spendRpc = read('lib/server/economy/execute-spend-rpc.ts')
const transfers = read('app/api/economy/transfers/route.ts')
const transferRequests = read('app/api/economy/transfer-requests/route.ts')
const listings = read('app/api/marketplace/listings/route.ts')
const orders = read('app/api/marketplace/orders/route.ts')
const orderPay = read('app/api/marketplace/orders/[orderId]/pay/route.ts')
const membership = read('app/api/membership/activate/route.ts')
const utility = read('app/api/economy/utility/route.ts')
const payouts = read('app/api/marketplace/payouts/route.ts')

const pass = []
const blockers = []
const manual = []
function check(label, ok) { (ok ? pass : blockers).push(label) }

check('Official Pi SDK initialization is present and resolves sandbox mode from environment/host', /Pi\.init/.test(runtime) && /resolvePiSandbox/.test(runtime) && /PI_NETWORK_CONFIG\.SDK_URL/.test(runtime))
check('Pi authentication result requires both UID and access token', /PI_AUTH_RESULT_MISSING_UID/.test(runtime) && /PI_AUTH_RESULT_MISSING_TOKEN/.test(runtime))
check('Backend Pi login verifies access token before durable identity/session work', /verifyPiAccessTokenDetailed\(accessToken\)/.test(authRoute) && /findOrCreateFromVerifiedPi/.test(authRoute) && /createSession/.test(authRoute))
check('Pi token is verified against the official Platform API with Bearer authorization', /env\.piPlatformApiUrl/.test(authServer) && /\/v2\/me/.test(authServer) && /Authorization:\s*`Bearer \$\{accessToken\}`/.test(authServer))
check('U2A payment approval and completion are server-side Platform API calls', /api\.minepi\.com\/v2/.test(paymentApi) && /\/approve/.test(paymentApi) && /\/complete/.test(paymentApi) && /Authorization:\s*`Key \$\{apiKey\}`/.test(paymentApi))
check('Incomplete Pi payments are recovered through the SDK callback path', /onIncompletePaymentFound/.test(runtime) && /recoverIncompletePayment/.test(incomplete))
check('Mainnet profile guard requires Mainnet network identity and keeps A2U/withdrawal execution fail-closed', /PI_NETWORK.*mainnet/.test(mainnetGuard) && ['PI_A2U_ENABLED=0','PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0','GHC_WITHDRAWALS_ENABLED=false'].every((flag) => mainnetGuard.includes(flag)) && /fail-closed/.test(mainnetGuard))

const ghcMarketplace = /GHC/.test(marketplaceApi) && /GHC/.test(marketplacePayApi) && /GHC/.test(marketplaceUi)
const ghcTransfers = /GHC/.test(transferApi)
if (ghcMarketplace || ghcTransfers) blockers.push('GHC remains a spendable/transferable transaction rail in Mainnet-capable marketplace/transfer code; Pi-only listing policy needs written exemption or a server-enforced Mainnet Pi-only mode')
check('Canonical GHC spend RPC blocks GHC debits when Pi-only mode is enabled', /isPiOnlyCommerceEnabled/.test(spendRpc))
check('GHC peer transfers and transfer requests are blocked in Pi-only mode', /isPiOnlyCommerceEnabled/.test(transfers) && /isPiOnlyCommerceEnabled/.test(transferRequests))
check('Marketplace listing create and public browse enforce Pi-only currency', /isPiOnlyCommerceEnabled/.test(listings))
check('Marketplace order creation and payment enforce Pi-only currency', /isPiOnlyCommerceEnabled/.test(orders) && /isPiOnlyCommerceEnabled/.test(orderPay))
check('GHC membership and utility spend are blocked in Pi-only mode', /isPiOnlyCommerceEnabled/.test(membership) && /isPiOnlyCommerceEnabled/.test(utility))
check('Seller payout intake enforces Pi-only currency', /isPiOnlyCommerceEnabled/.test(payouts))

manual.push('Pi Developer Portal: confirm separate Mainnet app registration, immutable network selection, current app configuration, developer KYC, HTTPS domain verification, and validation-key continuity')
manual.push('Pi Developer Portal: confirm Mainnet Server API Key, connected app wallet, approved Incoming Multisig Wallet, and any explicit Outgoing Wallet approval')
manual.push('Pi Browser: complete real Mainnet U2A payment, independent receipt/entitlement verification, incomplete-payment recovery, two-account and mobile acceptance')
manual.push('Privacy and redirects: review every collected profile field, privacy notice, WhatsApp/Facebook support/share action, and user-supplied external link for necessity and consent')
manual.push('Trademark: visually compare the complete app logo, icon, screenshots and full legacy color system against current Pi trademark guidance; Atlas accents alone are not a complete brand audit')

for (const label of pass) console.log(`PASS ${label}`)
for (const label of blockers) console.log(`BLOCKER ${label}`)
for (const label of manual) console.log(`MANUAL ${label}`)
console.log(`RUN682 Pi Mainnet source audit: ${pass.length} PASS, ${blockers.length} BLOCKER, ${manual.length} MANUAL`)
if (blockers.length) process.exitCode = 2
