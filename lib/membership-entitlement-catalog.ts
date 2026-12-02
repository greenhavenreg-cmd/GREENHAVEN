/**
 * Pure, shared membership privilege catalogue.
 *
 * This module is safe for both browser/domain composition and server authorization.
 * Keep tier privileges here so server feature gates and client plan presentation
 * consume the same canonical entitlement map without importing client domain logic.
 */
export type MembershipTierId = "free" | "vip" | "vvip"

export type EntitlementKey =
  | "badge_vip"
  | "badge_vvip"
  | "discovery_advanced_filters"
  | "discovery_priority"
  | "matching_enhanced_controls"
  | "matching_advanced"
  | "profile_customization"
  | "profile_premium_presentation"
  | "boost_post"
  | "boost_profile"
  | "story_analytics"
  | "marketplace_enhanced_visibility"
  | "marketplace_advanced_tools"
  | "community_premium_tools"
  | "community_advanced"
  | "media_limits_elevated"
  | "media_limits_max"
  | "ghc_earning_boost"
  | "ghc_earning_boost_high"
  | "platform_fee_discount"
  | "analytics_advanced"
  | "creator_business_tools"
  | "priority_support"
  | "exclusive_experiences"
  | "storage_elevated"


export const MEMBERSHIP_TIER_LIMITS = Object.freeze({
  free: Object.freeze({ mediaMaxPhotos: 6, mediaMaxStoryMb: 20, dailyBoosts: 0, ghcDailyEarnMultiplier: 1, platformFeeDiscountPct: 0 }),
  vip: Object.freeze({ mediaMaxPhotos: 12, mediaMaxStoryMb: 50, dailyBoosts: 3, ghcDailyEarnMultiplier: 1.5, platformFeeDiscountPct: 10 }),
  vvip: Object.freeze({ mediaMaxPhotos: 24, mediaMaxStoryMb: 100, dailyBoosts: 10, ghcDailyEarnMultiplier: 2, platformFeeDiscountPct: 20 }),
} satisfies Record<MembershipTierId, { mediaMaxPhotos: number; mediaMaxStoryMb: number; dailyBoosts: number; ghcDailyEarnMultiplier: number; platformFeeDiscountPct: number }> )

export const MEMBERSHIP_TIER_ENTITLEMENTS: Readonly<Record<MembershipTierId, readonly EntitlementKey[]>> = Object.freeze({
  free: Object.freeze([] as EntitlementKey[]),
  vip: Object.freeze([
    "badge_vip",
    "discovery_advanced_filters",
    "matching_enhanced_controls",
    "profile_customization",
    "discovery_priority",
    "boost_post",
    "boost_profile",
    "story_analytics",
    "marketplace_enhanced_visibility",
    "community_premium_tools",
    "media_limits_elevated",
    "ghc_earning_boost",
    "priority_support",
  ] as EntitlementKey[]),
  vvip: Object.freeze([
    "badge_vvip",
    "badge_vip",
    "discovery_advanced_filters",
    "discovery_priority",
    "matching_enhanced_controls",
    "matching_advanced",
    "profile_customization",
    "profile_premium_presentation",
    "boost_post",
    "boost_profile",
    "story_analytics",
    "marketplace_enhanced_visibility",
    "marketplace_advanced_tools",
    "community_premium_tools",
    "community_advanced",
    "media_limits_elevated",
    "media_limits_max",
    "ghc_earning_boost",
    "ghc_earning_boost_high",
    "platform_fee_discount",
    "analytics_advanced",
    "creator_business_tools",
    "priority_support",
    "exclusive_experiences",
    "storage_elevated",
  ] as EntitlementKey[]),
})


export type MembershipEntitlementReleaseState = "available" | "limited" | "not_enabled"

/**
 * Product truth for member-facing benefit disclosure. A tier may contain a
 * future entitlement before its consuming feature has shipped; UI must not
 * describe that privilege as currently usable until the integration is live.
 */
export const MEMBERSHIP_ENTITLEMENT_RELEASE_STATE: Readonly<Record<EntitlementKey, MembershipEntitlementReleaseState>> = Object.freeze({
  badge_vip: "available",
  badge_vvip: "available",
  discovery_advanced_filters: "not_enabled",
  discovery_priority: "not_enabled",
  matching_enhanced_controls: "not_enabled",
  matching_advanced: "not_enabled",
  profile_customization: "not_enabled",
  profile_premium_presentation: "not_enabled",
  boost_post: "not_enabled",
  boost_profile: "not_enabled",
  story_analytics: "not_enabled",
  marketplace_enhanced_visibility: "not_enabled",
  marketplace_advanced_tools: "not_enabled",
  community_premium_tools: "not_enabled",
  community_advanced: "not_enabled",
  media_limits_elevated: "not_enabled",
  media_limits_max: "not_enabled",
  ghc_earning_boost: "not_enabled",
  ghc_earning_boost_high: "not_enabled",
  platform_fee_discount: "not_enabled",
  analytics_advanced: "not_enabled",
  creator_business_tools: "limited",
  priority_support: "not_enabled",
  exclusive_experiences: "not_enabled",
  storage_elevated: "not_enabled",
})


export type MembershipPlanFeatureKey = "media_limits" | "daily_boosts" | "earning_multiplier" | "platform_fee_discount"

/** Release evidence for the numeric/soft-limit benefits carried beside entitlements. */
export const MEMBERSHIP_PLAN_FEATURE_RELEASE_STATE: Readonly<Record<MembershipPlanFeatureKey, MembershipEntitlementReleaseState>> = Object.freeze({
  media_limits: "not_enabled",
  daily_boosts: "not_enabled",
  earning_multiplier: "not_enabled",
  platform_fee_discount: "not_enabled",
})
