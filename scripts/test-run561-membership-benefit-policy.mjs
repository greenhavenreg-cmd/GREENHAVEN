#!/usr/bin/env node
import assert from "node:assert/strict"
import { MEMBERSHIP_ENTITLEMENT_RELEASE_STATE, MEMBERSHIP_PLAN_FEATURE_RELEASE_STATE, MEMBERSHIP_TIER_ENTITLEMENTS, MEMBERSHIP_TIER_LIMITS } from "../lib/membership-entitlement-catalog.ts"
const keys = Object.keys(MEMBERSHIP_ENTITLEMENT_RELEASE_STATE)
assert.equal(new Set(keys).size, keys.length, "entitlement keys must be unique")
assert.deepEqual(new Set(keys), new Set([...MEMBERSHIP_TIER_ENTITLEMENTS.vip, ...MEMBERSHIP_TIER_ENTITLEMENTS.vvip]), "every declared benefit must belong to at least one paid tier")
assert.ok(MEMBERSHIP_TIER_ENTITLEMENTS.vvip.length > MEMBERSHIP_TIER_ENTITLEMENTS.vip.length)
assert.ok(MEMBERSHIP_TIER_ENTITLEMENTS.vip.every((key) => MEMBERSHIP_TIER_ENTITLEMENTS.vvip.includes(key)), "VVIP must include every VIP entitlement")
for (const field of ["mediaMaxPhotos", "mediaMaxStoryMb", "dailyBoosts", "ghcDailyEarnMultiplier", "platformFeeDiscountPct"]) {
  assert.ok(MEMBERSHIP_TIER_LIMITS.free[field] <= MEMBERSHIP_TIER_LIMITS.vip[field], `${field}: VIP cannot be below Free`)
  assert.ok(MEMBERSHIP_TIER_LIMITS.vip[field] <= MEMBERSHIP_TIER_LIMITS.vvip[field], `${field}: VVIP cannot be below VIP`)
}
assert.equal(MEMBERSHIP_ENTITLEMENT_RELEASE_STATE.badge_vip, "available")
assert.equal(MEMBERSHIP_ENTITLEMENT_RELEASE_STATE.badge_vvip, "available")
assert.equal(MEMBERSHIP_ENTITLEMENT_RELEASE_STATE.creator_business_tools, "limited")
for (const key of ["boost_post", "boost_profile", "community_premium_tools", "community_advanced", "marketplace_advanced_tools", "discovery_advanced_filters", "matching_advanced", "story_analytics", "media_limits_elevated", "media_limits_max", "ghc_earning_boost", "ghc_earning_boost_high", "platform_fee_discount", "analytics_advanced", "priority_support", "exclusive_experiences", "storage_elevated"]) {
  assert.notEqual(MEMBERSHIP_ENTITLEMENT_RELEASE_STATE[key], "available", `${key} must not be enabled without a verified consumer`)
}
assert.deepEqual(Object.keys(MEMBERSHIP_PLAN_FEATURE_RELEASE_STATE).sort(), ["daily_boosts", "earning_multiplier", "media_limits", "platform_fee_discount"].sort())
console.log(`RUN561 membership benefit policy: ${keys.length} entitlement states, ${Object.keys(MEMBERSHIP_PLAN_FEATURE_RELEASE_STATE).length} plan-feature states, tier monotonicity passed.`)
