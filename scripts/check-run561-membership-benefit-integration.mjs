#!/usr/bin/env node
/** RUN561 membership benefit policy, API projection and destination-readiness audit. */
import { readFileSync, existsSync } from "node:fs"
const read = (p) => readFileSync(p, "utf8")
const catalog = read("lib/membership-entitlement-catalog.ts")
const domain = read("lib/domains/membership-domain.ts")
const snapshot = read("lib/server/membership/benefit-snapshot.ts")
const route = read("app/api/membership/benefits/route.ts")
const screen = read("components/ghc/premium-membership-screen.tsx")
const community = read("components/ghc/premium-community-hub.tsx")
const platform = read("app/api/communities/[id]/platform/route.ts")
const polls = read("app/api/communities/[id]/polls/route.ts")
const utility = read("app/api/economy/utility/route.ts")
const spend = read("lib/server/economy/spend-catalog.ts")
const pkg = JSON.parse(read("package.json"))
const lock = JSON.parse(read("package-lock.json"))
const checks = []
const add = (area, label, ok) => checks.push([`${area}: ${label}`, Boolean(ok)])
// Ten checks for each membership experience area (12 areas = 120 controls).
const groups = [
  ["Authority", [
    snapshot.includes("tryGetEntitlementAuthoritative"), snapshot.includes("row.tier"), snapshot.includes("row.active === true"), snapshot.includes("row.expiresAt"), snapshot.includes("perpetualComp"), snapshot.includes('active ? row.tier : "free"'), route.includes("resolveAuthenticatedUser"), route.includes("auth.userId"), route.includes("status: 503"), route.includes('"Cache-Control": "no-store, private"')]],
  ["CanonicalPolicy", [
    catalog.includes("MEMBERSHIP_TIER_ENTITLEMENTS"), catalog.includes("MEMBERSHIP_TIER_LIMITS"), catalog.includes("MEMBERSHIP_ENTITLEMENT_RELEASE_STATE"), catalog.includes("MEMBERSHIP_PLAN_FEATURE_RELEASE_STATE"), domain.includes("MEMBERSHIP_TIER_LIMITS.free"), domain.includes("MEMBERSHIP_TIER_LIMITS.vip"), domain.includes("MEMBERSHIP_TIER_LIMITS.vvip"), snapshot.includes("MEMBERSHIP_TIER_ENTITLEMENTS[tier]"), snapshot.includes("MEMBERSHIP_TIER_LIMITS[tier]"), snapshot.includes("tierProgression")]],
  ["TierFairness", [
    catalog.includes('free: Object.freeze({ mediaMaxPhotos: 6'), catalog.includes('vip: Object.freeze({ mediaMaxPhotos: 12'), catalog.includes('vvip: Object.freeze({ mediaMaxPhotos: 24'), catalog.includes("dailyBoosts: 3"), catalog.includes("dailyBoosts: 10"), catalog.includes("ghcDailyEarnMultiplier: 1.5"), catalog.includes("ghcDailyEarnMultiplier: 2"), catalog.includes("platformFeeDiscountPct: 10"), catalog.includes("platformFeeDiscountPct: 20"), snapshot.includes("vvipIsStrictSuperset")]],
  ["BenefitProjection", [
    snapshot.includes("entitlements ="), snapshot.includes("included"), snapshot.includes("releaseState"), snapshot.includes("usableNow"), snapshot.includes("planFeatures ="), snapshot.includes("limits:"), snapshot.includes("expiresAt:"), snapshot.includes("entitlementSource:"), route.includes("getMembershipBenefitSnapshot"), route.includes("benefits: result.snapshot")]],
  ["FeatureReleaseTruth", [
    catalog.includes('badge_vip: "available"'), catalog.includes('badge_vvip: "available"'), catalog.includes('creator_business_tools: "limited"'), catalog.includes('community_premium_tools: "not_enabled"'), catalog.includes('community_advanced: "not_enabled"'), catalog.includes('marketplace_advanced_tools: "not_enabled"'), catalog.includes('discovery_advanced_filters: "not_enabled"'), catalog.includes('matching_advanced: "not_enabled"'), catalog.includes('story_analytics: "not_enabled"'), catalog.includes('storage_elevated: "not_enabled"')]],
  ["PlanFeatureTruth", [
    catalog.includes('media_limits: "not_enabled"'), catalog.includes('daily_boosts: "not_enabled"'), catalog.includes('earning_multiplier: "not_enabled"'), catalog.includes('platform_fee_discount: "not_enabled"'), snapshot.includes('key === "media_limits"'), snapshot.includes('key === "daily_boosts"'), snapshot.includes('key === "earning_multiplier"'), snapshot.includes("platformFeeDiscountPct"), screen.includes("MEMBERSHIP_PLAN_FEATURE_RELEASE_STATE"), screen.includes("planFeatureAvailabilityLabel")]],
  ["MembershipScreen", [
    screen.includes("Explore membership tiers"), screen.includes("membership-compare-title"), screen.includes("membership-plan-result-count"), screen.includes("No membership tier matches"), screen.includes("membershipLifecycleState"), screen.includes("rolloutAcknowledged"), screen.includes("only benefits marked “Available now”"), screen.includes("membership-benefit-library-title"), screen.includes("BENEFIT_LIBRARY_GROUPS.map"), screen.includes("includedIn = TIER_ORDER.filter")]],
  ["CommunityWiring", [
    community.includes("Community ≠ Chat"), community.includes("onJoin"), community.includes("onLeave"), community.includes("onOpenChat"), community.includes("HUB_TABS"), platform.includes("gh_community_platform_get"), platform.includes("gh_community_announcement_create"), platform.includes("gh_community_event_create"), platform.includes("gh_community_resource_upsert"), polls.includes("gh_community_poll_create")]],
  ["CommunitySafety", [
    platform.includes("resolveAuthenticatedUser"), platform.includes("enforceUserMutationRateLimit"), platform.includes("readBoundedJson"), platform.includes("socialDbConfigured()"), platform.includes("gh_community_member_remove"), platform.includes("report_create"), polls.includes("gh_community_poll_vote"), polls.includes("gh_community_poll_create"), platform.includes("safeHttpsUrl"), platform.includes("safeResourceUrl")]],
  ["EconomySafety", [
    utility.includes("resolveAuthenticatedUser"), utility.includes("resolveSpendAmount"), utility.includes("UTILITY_EFFECT_NOT_CONFIGURED"), utility.includes("no GHC has been charged"), utility.includes("executeDurableGhcSpend"), spend.includes("community_tools_month"), spend.includes("boost_post"), spend.includes("boost_profile"), spend.includes("amountGhc"), utility.includes("clientRequestId")]],
  ["TierEntitlements", [
    catalog.includes('"badge_vip"'), catalog.includes('"community_premium_tools"'), catalog.includes('"community_advanced"'), catalog.includes('"creator_business_tools"'), catalog.includes('"priority_support"'), catalog.includes('"exclusive_experiences"'), catalog.includes('"storage_elevated"'), catalog.includes('"marketplace_advanced_tools"'), catalog.includes('"matching_advanced"'), catalog.includes('"ghc_earning_boost_high"')]],
  ["APIContract", [
    route.includes("export async function GET"), route.includes("AUTH_REQUIRED"), snapshot.includes("MEMBERSHIP_STORE_UNAVAILABLE"), route.includes("HEADERS"), route.includes("dynamic = \"force-dynamic\""), route.includes("runtime = \"nodejs\""), route.includes("NextResponse.json({ ok: true, benefits:"), snapshot.includes("Promise<"), snapshot.includes("ok: false"), snapshot.includes("loaded.source")]],
  ["ReleaseIntegrity", [
    pkg.version.length > 0 && read("lib/app-release.ts").includes(`APP_RELEASE_VERSION = "${pkg.version}"`), lock.version === pkg.version, lock.packages?.[""]?.version === pkg.version, existsSync("docs/RUN561-MEMBERSHIP-BENEFIT-INTEGRATION-2026-12-02.md"), existsSync("docs/UPGRADE-WORKLOG-0.338.214.md"), existsSync("scripts/test-run561-membership-benefit-policy.mjs"), read("lib/app-release.ts").includes(pkg.version), read("docs/SOURCE_OF_TRUTH.md").includes("Authoritative user-supplied baseline") && read("docs/SOURCE_OF_TRUTH.md").includes("RUN624"), read("docs/PROJECT_TRUTH.md").includes("NOT APPROVED"), read("VERIFIED_MANIFEST.txt").includes("MIGRATION")]],
]
for (const [area, controls] of groups) {
  if (controls.length !== 10) throw new Error(`${area} expected 10 controls, got ${controls.length}`)
  controls.forEach((ok, i) => add(area, `control ${i + 1}`, ok))
}
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); if (!ok) failed++ }
console.log(`RUN561 Membership benefit integration: ${checks.length - failed}/${checks.length} controls passed.`)
if (failed) process.exit(1)
