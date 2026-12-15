import fs from "node:fs"
import assert from "node:assert/strict"
const profile = fs.readFileSync("config/testnet.env.example", "utf8")
const payments = fs.readFileSync("config/testnet-payments.env.example", "utf8")
const root = fs.readFileSync(".env.example", "utf8")
const required = [
  "GH_DEPLOYMENT_PROFILE=testnet", "NEXT_PUBLIC_GH_DEPLOYMENT_PROFILE=testnet",
  "PI_NETWORK=testnet", "NEXT_PUBLIC_GH_PI_NETWORK=testnet", "NEXT_PUBLIC_PI_SANDBOX=true",
  "PI_ENV=production", "GHC_ENV=testnet", "GHC_TESTNET_UNLOCK=1",
  "GHC_BUY_WITH_PI_ENABLED=false", "GHC_ACTIVITY_REWARDS_ENABLED=1",
  "GHC_REGISTRATION_BONUS_ENABLED=1", "GHC_CURATION_REDISTRIBUTE_ENABLED=1",
  "GHC_REFERRAL_SETTLEMENT_ENABLED=1", "GHC_WITHDRAWALS_ENABLED=false",
  "GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED=false", "GHC_PI_ONLY_COMMERCE=1", "PI_A2U_TESTNET_ONLY=true",
  "PI_A2U_ENABLED=false", "PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=false",
  "PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=false", "PI_EARNINGS_AUTO_EXECUTE=false",
  "PAYSTACK_TRANSFERS_ENABLED=false", "PAYSTACK_LIVE_TRANSFERS_APPROVED=false",
]
for (const entry of required) assert.ok(profile.includes(entry), `missing Testnet profile value: ${entry}`)
assert.ok(payments.includes("GHC_TIPS_ENABLED=false"))
assert.ok(payments.includes("GHC_BUY_WITH_PI_ENABLED=false"))
assert.ok(payments.includes("GHC_WITHDRAWALS_ENABLED=false"))
assert.ok(payments.includes("GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED=false"))
assert.ok(payments.includes("GHC_PI_ONLY_COMMERCE=1"))
assert.ok(payments.includes("PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=false"))
assert.ok(payments.includes("PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=false"))
assert.ok(payments.includes("PI_EARNINGS_AUTO_EXECUTE=false"))
assert.ok(root.includes("NEXT_PUBLIC_PI_SANDBOX=true"), "generic template must remain Testnet-oriented")
assert.ok(root.includes("GHC_WITHDRAWALS_ENABLED=false"), "generic template must remain fail-closed")
assert.ok(/^PAYSTACK_SECRET_KEY=$/m.test(profile), "Testnet profile must not contain a Paystack credential")
const policyFiles = [
  "app/api/marketplace/listings/route.ts",
  "app/api/marketplace/orders/[orderId]/pay/route.ts",
  "app/api/membership/activate/route.ts",
  "app/api/social/tips/route.ts",
  "app/api/economy/transfers/route.ts",
  "app/api/economy/transfer-requests/route.ts",
]
for (const file of policyFiles) {
  const source = fs.readFileSync(file, "utf8")
  assert.ok(source.includes("isPiOnlyCommerceEnabled"), `${file} must enforce Pi-only commerce`)
}
console.log(`RUN686 Testnet Pi-only exchange / GHC reward-fuel policy: PASS (${required.length} profile settings + ${policyFiles.length} server gates)`)
