#!/usr/bin/env node
/** RUN694 Plan 2: Mainnet payout and wallet-authorization isolation contract. */
import { readFileSync } from "node:fs"

const read = (path) => readFileSync(path, "utf8")
const checks = []
const check = (name, ok) => checks.push([name, Boolean(ok)])
const withdrawable = read("app/api/economy/earnings/withdrawable/route.ts")
const walletAuth = read("app/api/identity/wallet-authorization/route.ts")
const identity = read("app/api/identity/me/route.ts")
const staleHolds = read("app/api/economy/maintenance/release-stale-holds/route.ts")
const health = read("lib/server/health/withdrawals-health.ts")
const mainnetEnv = read("config/mainnet.env.example")
const mainnetReleaseEnv = read("release/mainnet/.env.example")
const testnetEnv = read("config/testnet.env.example")
const piOnly = read("lib/server/economy/pi-only-commerce.ts")
const communityRoute = read("app/api/communities/route.ts")
const communityModal = read("components/ghc/create-group-modal.tsx")
const marketplaceUi = read("components/ghc/marketplace-screen.tsx")
const membershipUi = read("components/ghc/premium-membership-screen.tsx")

check("Mainnet detection includes the explicit deployment profile and Pi network", /GH_DEPLOYMENT_PROFILE[\s\S]{0,180}PI_NETWORK/.test(piOnly) && /isMainnetDeployment/.test(piOnly))
check("withdrawable endpoint exits before ledger and wallet-authorization RPCs on Mainnet", /if \(isMainnetDeployment\(\)\)[\s\S]{0,800}No earnings or wallet-authorization RPC was called[\s\S]{0,240}const limit = await checkDurableRateLimit/.test(withdrawable))
check("disabled withdrawal response preserves the wallet UI zero-balance and ineligible contract", /available: 0, reserved: 0, pending: 0, paid: 0, withdrawable: 0[\s\S]{0,220}availableAtomic: 0, reservedAtomic: 0, pendingAtomic: 0, paidAtomic: 0, withdrawableAtomic: 0[\s\S]{0,180}eligible: false/.test(withdrawable))
check("wallet-authorization GET exits before status RPC on Mainnet", /if \(isMainnetDeployment\(\)\)[\s\S]{0,500}No wallet-authorization RPC was called[\s\S]{0,180}const limit = await checkDurableRateLimit/.test(walletAuth))
const postStart = walletAuth.indexOf("export async function POST")
const postGate = walletAuth.indexOf("MAINNET_OUTGOING_WALLET_NOT_APPROVED", postStart)
const postProof = walletAuth.indexOf("verifyWalletConsentProof", postStart)
check("wallet-authorization POST rejects Mainnet grants before consent or grant RPC", postStart >= 0 && postGate > postStart && postProof > postGate)
const deleteStart = walletAuth.indexOf("export async function DELETE")
const deleteGate = walletAuth.indexOf("MAINNET_OUTGOING_WALLET_NOT_APPROVED", deleteStart)
const deleteRpc = walletAuth.indexOf("revokeWalletAuthorization", deleteStart)
check("wallet-authorization DELETE rejects Mainnet revocation path before RPC", deleteStart >= 0 && deleteGate > deleteStart && deleteRpc > deleteGate)
check("identity endpoint returns disabled authorization status without calling authorization RPC on Mainnet", /walletAuthorization: isMainnetDeployment\(\)[\s\S]{0,320}: await getWalletAuthorization/.test(identity))
check("stale-hold cron exits before privileged database and financial RPCs on Mainnet", /if \(isMainnetDeployment\(\)\)[\s\S]{0,450}MAINNET_FINANCIAL_EXECUTION_DISABLED[\s\S]{0,180}const env = readGhcServerEnv/.test(staleHolds))
check("withdrawal health skips both Testnet wallet-authorization probes on Mainnet", (health.match(/MAINNET_PAYOUTS_DISABLED/g) || []).length >= 2 && /No Testnet-only wallet-authorization RPC was called/.test(health))
check("canonical and release Mainnet environment templates are byte-identical", mainnetReleaseEnv === mainnetEnv)
check("Mainnet contains no Testnet-only A2U flag and all payout approvals remain explicitly fail-closed", !/^PI_A2U_TESTNET_ONLY=/m.test(mainnetEnv) && /^PI_A2U_MAINNET_APPROVED=0$/m.test(mainnetEnv) && /^PI_A2U_OUTGOING_WALLET_APPROVED=0$/m.test(mainnetEnv) && /^PI_A2U_ENABLED=0$/m.test(mainnetEnv) && /^PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0$/m.test(mainnetEnv) && /^PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0$/m.test(mainnetEnv) && /^PI_EARNINGS_AUTO_EXECUTE=false$/m.test(mainnetEnv) && /^PI_EARNINGS_ADAPTERS_ENABLED=0$/m.test(mainnetEnv))
check("Testnet outbound A2U transfers and payout requests remain disabled by owner policy while Mainnet stays fail-closed", ["PI_A2U_TESTNET_ONLY=true", "PI_A2U_ENABLED=false", "PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=false", "PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=false"].every((line) => new RegExp(`^${line.replace(/[.*+?^${}()|[\\]\\]/g, "\\\\$&")}$`, "m").test(testnetEnv)) && !/^PI_A2U_TESTNET_ONLY=/m.test(mainnetEnv) && /^PI_A2U_ENABLED=0$/m.test(mainnetEnv) && /^PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0$/m.test(mainnetEnv) && /^PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0$/m.test(mainnetEnv))
check("community creation forces the Pi fee server-side and hides the GHC fee selector", /quoteCommunityCreateFee\(isPiOnlyCommerceEnabled\(\) \? "PI"/.test(communityRoute) && /filter\(\(rail\) => !isPiOnlyCommerceClient\(\) \|\| rail === "PI"\)/.test(communityModal))
check("marketplace hides GHC listing/fee selectors and blocks legacy non-Pi checkout", marketplaceUi.includes('filter((c) => !isPiOnlyCommerceClient() || c === "PI")') && marketplaceUi.includes('filter((rail) => !isPiOnlyCommerceClient() || rail === "PI")') && /legacy listing uses a non-Pi currency/.test(marketplaceUi))
check("Mainnet membership UI hides GHC while retaining non-Mainnet utility option", membershipUi.includes('!isMainnetClient() ? (<div') && membershipUi.includes('!isMainnetClient() ? (<button'))
check("Testnet root example remains separately sandbox-fenced", /^PI_NETWORK=testnet$/m.test(read(".env.example")) && /^NEXT_PUBLIC_PI_SANDBOX=true$/m.test(read(".env.example")))

let failed = 0
for (const [name, ok] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`)
  if (!ok) failed++
}
console.log(`\nRUN694 Mainnet payout isolation: ${checks.length - failed}/${checks.length} passed`)
if (failed) process.exit(1)
