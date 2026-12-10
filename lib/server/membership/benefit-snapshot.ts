import {
  MEMBERSHIP_ENTITLEMENT_RELEASE_STATE,
  MEMBERSHIP_PLAN_FEATURE_RELEASE_STATE,
  MEMBERSHIP_TIER_ENTITLEMENTS,
  MEMBERSHIP_TIER_LIMITS,
  type EntitlementKey,
  type MembershipPlanFeatureKey,
  type MembershipTierId,
} from "@/lib/membership-entitlement-catalog"
import { tryGetEntitlementAuthoritative } from "@/lib/server/membership/entitlement-store"

export type MembershipBenefitSnapshot = {
  tier: MembershipTierId
  active: boolean
  expiresAt: number | null
  entitlementSource: "db" | "default" | "memory"
  entitlements: Array<{ key: EntitlementKey; included: boolean; releaseState: string; usableNow: boolean }>
  planFeatures: Array<{ key: MembershipPlanFeatureKey; value: number; releaseState: string; usableNow: boolean }>
  limits: typeof MEMBERSHIP_TIER_LIMITS[MembershipTierId]
  tierProgression: { vipEntitlements: number; vvipEntitlements: number; vvipIsStrictSuperset: boolean }
}

export async function getMembershipBenefitSnapshot(userId: string): Promise<
  | { ok: true; snapshot: MembershipBenefitSnapshot }
  | { ok: false; error: "MEMBERSHIP_STORE_UNAVAILABLE" }
> {
  const loaded = await tryGetEntitlementAuthoritative(userId)
  if (!loaded.ok) return { ok: false, error: "MEMBERSHIP_STORE_UNAVAILABLE" }
  const row = loaded.entitlement
  const perpetualComp = (row.source === "comp" || row.billingPeriod === "comp") && row.expiresAt == null
  const active = row.tier === "free" ? true : row.active === true && (perpetualComp || (Number.isFinite(row.expiresAt) && Number(row.expiresAt) > Date.now()))
  const tier: MembershipTierId = active ? row.tier : "free"
  const entitlements = (Object.keys(MEMBERSHIP_ENTITLEMENT_RELEASE_STATE) as EntitlementKey[]).map((key) => {
    const included = MEMBERSHIP_TIER_ENTITLEMENTS[tier].includes(key)
    const releaseState = MEMBERSHIP_ENTITLEMENT_RELEASE_STATE[key]
    return { key, included, releaseState, usableNow: included && releaseState === "available" }
  })
  const planFeatures = (Object.keys(MEMBERSHIP_PLAN_FEATURE_RELEASE_STATE) as MembershipPlanFeatureKey[]).map((key) => {
    const value = key === "media_limits" ? MEMBERSHIP_TIER_LIMITS[tier].mediaMaxPhotos
      : key === "daily_boosts" ? MEMBERSHIP_TIER_LIMITS[tier].dailyBoosts
      : key === "earning_multiplier" ? MEMBERSHIP_TIER_LIMITS[tier].ghcDailyEarnMultiplier
      : MEMBERSHIP_TIER_LIMITS[tier].platformFeeDiscountPct
    const releaseState = MEMBERSHIP_PLAN_FEATURE_RELEASE_STATE[key]
    return { key, value, releaseState, usableNow: releaseState === "available" }
  })
  const vipSet = new Set(MEMBERSHIP_TIER_ENTITLEMENTS.vip)
  const vvipSet = new Set(MEMBERSHIP_TIER_ENTITLEMENTS.vvip)
  return {
    ok: true,
    snapshot: {
      tier,
      active,
      expiresAt: active && row.expiresAt != null ? row.expiresAt : null,
      entitlementSource: loaded.source,
      entitlements,
      planFeatures,
      limits: MEMBERSHIP_TIER_LIMITS[tier],
      tierProgression: {
        vipEntitlements: vipSet.size,
        vvipEntitlements: vvipSet.size,
        vvipIsStrictSuperset: [...vipSet].every((key) => vvipSet.has(key)) && vvipSet.size > vipSet.size,
      },
    },
  }
}
