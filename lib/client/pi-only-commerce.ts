/**
 * Mainnet and Testnet identities are immutable in the app bundle. Both networks
 * enforce Pi-only commerce; Testnet GHC membership upgrades remain a separate
 * non-commerce utility feature.
 */
export function isMainnetClient(): boolean {
  return String(process.env.NEXT_PUBLIC_GH_DEPLOYMENT_PROFILE || process.env.NEXT_PUBLIC_PI_NETWORK || "")
    .trim().toLowerCase() === "mainnet"
}

export function isTestnetClient(): boolean {
  return String(process.env.NEXT_PUBLIC_GH_DEPLOYMENT_PROFILE || process.env.NEXT_PUBLIC_PI_NETWORK || "")
    .trim().toLowerCase() === "testnet"
}

export function isPiOnlyCommerceClient(): boolean {
  // Match the server policy: deployed Mainnet and Testnet are both Pi-only.
  // Testnet GHC membership upgrades remain a separate, non-commerce utility sink.
  if (isMainnetClient() || isTestnetClient()) return true
  const raw = String(process.env.NEXT_PUBLIC_GHC_PI_ONLY_COMMERCE ?? "1").trim().toLowerCase()
  if (["0", "false", "no", "off"].includes(raw)) return false
  return true
}
