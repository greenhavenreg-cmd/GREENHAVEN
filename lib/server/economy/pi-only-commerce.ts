/**
 * Pi ecosystem listing posture:
 * When enabled, in-app commerce fees and paid services settle in π only.
 * GHC remains an internal reward/utility balance (daily claim, referrals, missions).
 * Testnet may separately enable GHC membership upgrades as a utility sink; this
 * does not enable GHC marketplace, listing, community-fee, or seller-settlement rails.
 *
 * Env: GHC_PI_ONLY_COMMERCE=1 (or true/yes/on)
 * Default ON for production-mainnet-oriented safety; set 0 to re-enable dual-rail fees.
 */

export function isMainnetDeployment(): boolean {
  return String(process.env.GH_DEPLOYMENT_PROFILE || "").trim().toLowerCase() === "mainnet" ||
    String(process.env.PI_NETWORK || "").trim().toLowerCase() === "mainnet"
}

export function isTestnetDeployment(): boolean {
  return String(process.env.GH_DEPLOYMENT_PROFILE || "").trim().toLowerCase() === "testnet" ||
    String(process.env.PI_NETWORK || "").trim().toLowerCase() === "testnet"
}

export function isPiOnlyCommerceEnabled(): boolean {
  // Both deployed networks are policy-locked to Pi-only exchange. An accidental
  // environment override must never re-enable GHC as a commercial payment rail.
  if (isMainnetDeployment() || isTestnetDeployment()) return true
  const raw = String(process.env.GHC_PI_ONLY_COMMERCE ?? "1").trim().toLowerCase()
  if (["0", "false", "no", "off"].includes(raw)) return false
  return true
}

/**
 * GHC membership upgrades are a non-transferable in-app utility sink.
 * Testnet may exercise them in the isolated Pi Sandbox. Mainnet remains closed
 * until both the feature flag and an explicit Mainnet compliance approval exist.
 */
export function isGhcMembershipUpgradeEnabled(): boolean {
  const enabled = String(process.env.GHC_MEMBERSHIP_UPGRADES_ENABLED || "").trim().toLowerCase() === "true"
  if (!enabled) return false
  if (isMainnetDeployment()) {
    return String(process.env.GHC_MAINNET_MEMBERSHIP_UPGRADES_APPROVED || "").trim().toLowerCase() === "true"
  }
  const profile = String(process.env.GH_DEPLOYMENT_PROFILE || "").trim().toLowerCase()
  return profile === "testnet" &&
    String(process.env.PI_NETWORK || "").trim().toLowerCase() === "testnet" &&
    String(process.env.VERCEL_ENV || "").trim().toLowerCase() !== "production" &&
    String(process.env.NEXT_PUBLIC_PI_SANDBOX || "").trim().toLowerCase() === "true"
}

export function commerceFeeCurrency(): "PI" {
  return "PI"
}
