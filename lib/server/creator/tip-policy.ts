import { isMainnetDeployment, isTestnetDeployment } from "../economy/pi-only-commerce.ts"

/**
 * Creator tips require durable intent and settlement RPCs.
 * Mainnet remains closed while its corresponding migration set is held for
 * disposable PostgreSQL rehearsal and explicit release approval.
 */
export function isCreatorTipRailEnabled(): boolean {
  if (isMainnetDeployment()) return false
  if (isTestnetDeployment()) return true

  const isProduction =
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL_ENV === "production" ||
    process.env.GHC_ENV === "production"

  // Unknown production configuration must not activate a money-moving rail.
  return !isProduction
}
