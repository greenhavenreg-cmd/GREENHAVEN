/**
 * @deprecated RUN578 Phase 1: legacy navigation metadata only.
 * Runtime shell authority is lib/navigation/destinations.ts, imported by
 * components/ghc/app.tsx. Keep this file temporarily for compatibility; do not
 * add new consumers or treat its tab list as the visible navigation contract.
 * Removal requires a repository-wide import/deep-link compatibility check.
 */
/**
 * Phase 2B — mobile primary navigation.
 * Home | Discovery | Communities | Cart | Messages | Profile
 */
export type PrimaryTabId = "home" | "cart" | "wallet" | "profile"

export const PRIMARY_TABS: Array<{
  id: PrimaryTabId
  label: string
  ariaLabel: string
}> = [
  { id: "home", label: "Home", ariaLabel: "Home feed" },
  { id: "cart", label: "Cart", ariaLabel: "Marketplace cart" },
  { id: "wallet", label: "Wallet", ariaLabel: "Wallet and balances" },
  { id: "profile", label: "Profile", ariaLabel: "Your profile" },
]

/** Secondary destinations — not primary chrome */
export const SECONDARY_DESTINATIONS = [
  "communities",
  "messages",
  "discover",
  "rewards",
  "membership",
  "settings",
  "notifications",
] as const
