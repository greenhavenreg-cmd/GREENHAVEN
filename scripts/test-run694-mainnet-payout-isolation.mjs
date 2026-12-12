#!/usr/bin/env node
/** RUN694 runtime regression: deployment identity and Mainnet financial posture fail closed. */
import assert from "node:assert/strict"

const names = [
  "GH_DEPLOYMENT_PROFILE",
  "PI_NETWORK",
  "VERCEL_ENV",
  "NEXT_PUBLIC_PI_SANDBOX",
  "GHC_MEMBERSHIP_UPGRADES_ENABLED",
  "GHC_MAINNET_MEMBERSHIP_UPGRADES_APPROVED",
  "GHC_PI_ONLY_COMMERCE",
]
const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]))
const restore = () => {
  for (const name of names) {
    if (previous[name] === undefined) delete process.env[name]
    else process.env[name] = previous[name]
  }
}

try {
  const { isMainnetDeployment, isPiOnlyCommerceEnabled, isGhcMembershipUpgradeEnabled } =
    await import("../lib/server/economy/pi-only-commerce.ts")

  process.env.GH_DEPLOYMENT_PROFILE = "testnet"
  process.env.PI_NETWORK = "mainnet"
  assert.equal(isMainnetDeployment(), true, "Mainnet network identity must fail closed despite a Testnet profile")

  process.env.GH_DEPLOYMENT_PROFILE = "mainnet"
  process.env.PI_NETWORK = "testnet"
  assert.equal(isMainnetDeployment(), true, "Mainnet deployment profile must fail closed despite a Testnet network value")

  process.env.GH_DEPLOYMENT_PROFILE = "testnet"
  process.env.PI_NETWORK = "testnet"
  assert.equal(isMainnetDeployment(), false, "a correctly configured Testnet must not be classified as Mainnet")
  assert.equal(isPiOnlyCommerceEnabled(), true, "commercial exchange remains Pi-only on Testnet")

  process.env.GH_DEPLOYMENT_PROFILE = "mainnet"
  process.env.PI_NETWORK = "mainnet"
  process.env.GHC_MEMBERSHIP_UPGRADES_ENABLED = "true"
  process.env.GHC_MAINNET_MEMBERSHIP_UPGRADES_APPROVED = "false"
  assert.equal(isPiOnlyCommerceEnabled(), true, "commercial exchange remains Pi-only on Mainnet")
  assert.equal(isGhcMembershipUpgradeEnabled(), false, "Mainnet GHC membership utility remains closed without explicit approval")

  console.log("PASS — RUN694 deployment identity and Mainnet financial posture runtime (6 assertions)")
} finally {
  restore()
}
