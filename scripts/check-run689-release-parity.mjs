#!/usr/bin/env node
import fs from "node:fs"
import assert from "node:assert/strict"

const read = (path) => fs.readFileSync(path, "utf8")
const parseEnv = (path) => Object.fromEntries(read(path).split(/\r?\n/).flatMap((line) => {
  const trimmed = line.trim()
  if (!trimmed || trimmed.startsWith("#")) return []
  const index = trimmed.indexOf("=")
  if (index < 0) return []
  return [[trimmed.slice(0, index).trim(), trimmed.slice(index + 1).trim()]]
}))
const pkg = JSON.parse(read("package.json"))
const appRelease = read("lib/app-release.ts")
const lock = JSON.parse(read("package-lock.json"))
const contract = JSON.parse(read("config/release-parity.json"))
const testnet = parseEnv("config/testnet.env.example")
const testnetPayments = parseEnv("config/testnet-payments.env.example")
const mainnet = parseEnv("config/mainnet.env.example")
const mainnetContract = JSON.parse(read("config/mainnet-release-contract.json"))
const currentBuildContext = read("docs/CURRENT_BUILD_CONTEXT.md")
const currentCandidate = currentBuildContext.match(/Current review candidate:\*\* (RUN\d+) \(`([^`]+)`\)/)
const membership = read("lib/server/economy/pi-only-commerce.ts")
const membershipRoute = read("app/api/membership/activate/route.ts")
const identityRoute = read("app/api/identity/me/route.ts")
const listingsRoute = read("app/api/marketplace/listings/route.ts")
const orderPayRoute = read("app/api/marketplace/orders/[orderId]/pay/route.ts")
const authRoute = read("app/api/auth/pi/route.ts")
const payoutProcessRoute = read("app/api/economy/earnings/withdrawals/process/route.ts")
const payoutWorkerRoute = read("app/api/economy/earnings/withdrawals/execute/route.ts")
const payoutRequestRoute = read("app/api/economy/earnings/withdrawals/route.ts")
const payoutReadinessRoute = read("app/api/economy/earnings/withdrawals/readiness/route.ts")
const checks = [
  ["package, lockfile, in-app release identity and release contract share the canonical product version", pkg.version === contract.productVersion && lock.version === contract.productVersion && lock.packages?.[""]?.version === contract.productVersion && appRelease.includes(`APP_RELEASE_VERSION = "${pkg.version}"`) ],
  ["both environments are defined under one shared release train", currentCandidate && contract.releaseTrain === currentCandidate[1] && contract.productVersion === currentCandidate[2] && contract.sourceOfTruth === "single-shared-source-tree" && contract.environments.testnet && contract.environments.mainnet],
  ["the release contract defines one common feature set", Array.isArray(contract.sharedFeatureSet) && contract.sharedFeatureSet.length >= 12 && new Set(contract.sharedFeatureSet).size === contract.sharedFeatureSet.length],
  ["Testnet is explicitly the first-to-live Pi Sandbox environment", testnet.GH_DEPLOYMENT_PROFILE === "testnet" && testnet.PI_NETWORK === "testnet" && testnet.NEXT_PUBLIC_PI_SANDBOX === "true"],
  ["Mainnet is explicitly production network and not sandbox", mainnet.GH_DEPLOYMENT_PROFILE === "mainnet" && mainnet.PI_NETWORK === "mainnet" && mainnet.NEXT_PUBLIC_PI_SANDBOX === "false"],
  ["both environments enforce Pi-only marketplace/commercial exchange even if an env override is wrong", testnet.GHC_PI_ONLY_COMMERCE === "1" && mainnet.GHC_PI_ONLY_COMMERCE === "1" && /isMainnetDeployment\(\) \|\| isTestnetDeployment\(\)/.test(read("lib/server/economy/pi-only-commerce.ts")) && /isPiOnlyCommerceEnabled/.test(listingsRoute) && /isPiOnlyCommerceEnabled/.test(orderPayRoute)],
  ["Testnet GHC membership utility spend is explicitly enabled", testnet.GHC_MEMBERSHIP_UPGRADES_ENABLED === "true" && testnetPayments.GHC_MEMBERSHIP_UPGRADES_ENABLED === "true"],
  ["Mainnet GHC membership utility spend remains gated pending approval", mainnet.GHC_MEMBERSHIP_UPGRADES_ENABLED === "false" && mainnet.GHC_MAINNET_MEMBERSHIP_UPGRADES_APPROVED === "false" && /isGhcMembershipUpgradeEnabled/.test(membership)],
  ["membership API and identity capability response use the same server gate", /isGhcMembershipUpgradeEnabled/.test(membershipRoute) && /isGhcMembershipUpgradeEnabled/.test(identityRoute)],
  ["Testnet one-time 100 PI registration campaign is configured, Mainnet campaign is off", testnet.GHC_REGISTRATION_BONUS_ENABLED === "1" && mainnet.GHC_REGISTRATION_BONUS_ENABLED === "0" && /REGISTRATION_BONUS_PI\s*=\s*100/.test(read("lib/server/earnings/registration-bonus.ts"))],
  ["Testnet outbound Pi A2U transfers and payout requests remain disabled by owner policy", testnet.PI_A2U_TESTNET_ONLY === "true" && testnet.PI_A2U_ENABLED === "false" && testnet.PI_EARNINGS_PAYOUT_REQUESTS_ENABLED === "false" && testnet.PI_EARNINGS_PAYOUT_EXECUTION_ENABLED === "false" && testnet.PI_EARNINGS_AUTO_EXECUTE === "false"],
  ["manual user-triggered A2U execution is not incorrectly coupled to unattended auto-execution", /PI_EARNINGS_PAYOUT_EXECUTION_ENABLED/.test(payoutProcessRoute) && !/testnetOperatorFlag\("PI_EARNINGS_AUTO_EXECUTE"\)/.test(payoutProcessRoute) && !/PI_EARNINGS_AUTO_EXECUTE/.test(payoutWorkerRoute)],
  ["payout request and readiness gates require manual request/execution flags but not auto-execution", /PI_EARNINGS_PAYOUT_REQUESTS_ENABLED/.test(payoutRequestRoute) && /PI_EARNINGS_PAYOUT_EXECUTION_ENABLED/.test(payoutRequestRoute) && !/PI_EARNINGS_AUTO_EXECUTE/.test(payoutRequestRoute) && /PI_EARNINGS_PAYOUT_REQUESTS_ENABLED/.test(payoutReadinessRoute) && /PI_EARNINGS_PAYOUT_EXECUTION_ENABLED/.test(payoutReadinessRoute) && !/PI_EARNINGS_AUTO_EXECUTE/.test(payoutReadinessRoute)],
  ["the payout worker enforces the Testnet A2U and execution gates independently", /a2uTestnetGate\(resolvePiSandbox\(\),\s*\["PI_A2U_ENABLED","PI_A2U_TESTNET_ONLY","PI_EARNINGS_PAYOUT_EXECUTION_ENABLED"\]\)/.test(payoutWorkerRoute)],
  ["Mainnet Pi A2U remains closed until separate approval", ["PI_A2U_ENABLED=0","PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0","PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0","PI_EARNINGS_AUTO_EXECUTE=false"].every((line) => read("config/mainnet.env.example").split(/\r?\n/).includes(line))],
  ["GHC cannot be transferred, tipped, withdrawn, or used for seller settlement in Testnet or Mainnet", testnet.GHC_BUY_WITH_PI_ENABLED === "false" && testnet.GHC_TIPS_ENABLED === "false" && testnet.GHC_WITHDRAWALS_ENABLED === "false" && testnet.GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED === "false" && mainnet.GHC_WITHDRAWALS_ENABLED === "false" && mainnet.GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED === "false"],
  ["Mainnet promotion contract requires Testnet evidence and explicit approval", contract.promotionGates.includes("testnet-functional-acceptance") && contract.promotionGates.includes("explicit-mainnet-human-approval") && contract.nonNegotiable.noAutomaticMainnetPromotion === true],
  ["the Testnet-only membership legacy flag is absent from executable source", !membershipRoute.includes("GHC_TESTNET_MEMBERSHIP_UPGRADES_ENABLED") && !membership.includes("GHC_TESTNET_MEMBERSHIP_UPGRADES_ENABLED")],
  ["the Pi sign-in path invokes the idempotent registration reward reconciler", /claimRegistrationBonus\(record\.ghUserId\)/.test(authRoute)],
]
for (const [label, passed] of checks) {
  console.log(`${passed ? "PASS" : "FAIL"} ${label}`)
}
assert.ok(checks.every(([, passed]) => passed), "shared release parity contract failed")
console.log(`Shared release parity: PASS (${checks.length}/${checks.length})`)
