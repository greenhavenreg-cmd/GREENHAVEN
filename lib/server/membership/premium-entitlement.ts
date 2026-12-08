import { resolveUnifiedEntitlements } from "@/lib/server/membership/unified-entitlement-resolver"
import type { PremiumServiceEntitlement } from "@/lib/premium-service-catalog"

/** Server-only Premium gate. Membership status never grants Premium capabilities. */
export async function hasPremiumServiceEntitlement(userId: string, key: PremiumServiceEntitlement): Promise<boolean> {
  const resolved = await resolveUnifiedEntitlements(userId)
  return resolved.ok && resolved.premium.active && resolved.premium.entitlements.includes(key)
}
