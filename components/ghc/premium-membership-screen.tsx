"use client"

import { GHCSearchField } from "./filtering/ghc-search-field"
import { fetchWithTimeout } from "@/lib/client/fetch-timeout"
import { MembershipScreenSkeleton } from "@/components/ghc/skeleton-loaders"

import { useState, useEffect, useRef } from "react"
import { useDialogA11y } from "@/hooks/use-dialog-a11y"
import {
  ArrowLeft,
  Check,
  Crown,
  Loader2,
  Sparkles,
  ChevronRight,
  Filter,
  Users,
  MessageCircle,
  Store,
  BarChart3,
  ImageIcon,
  Headphones,
  BadgeCheck,
  Search,
} from "lucide-react"
import { GhcCoinIcon } from "./ghc-coin-icon"
import { getBoundDomainServices } from "@/lib/domains/compat"
import { getMembershipGhcPrice, getMembershipPiPrice, type PaidMembershipMonths } from "@/lib/membership-pricing"
import { MEMBERSHIP_ENTITLEMENT_RELEASE_STATE, MEMBERSHIP_PLAN_FEATURE_RELEASE_STATE, type MembershipPlanFeatureKey } from "@/lib/membership-entitlement-catalog"
import {
  MEMBERSHIP_PLANS,
  type MembershipTierId,
  type EntitlementKey,
  type MembershipStatus,
} from "@/lib/domains/membership-domain"
import { useGHC } from "@/contexts/ghc-context"
import { isPiPaymentsAvailable } from "@/lib/gh-pay"
import { isMainnetClient } from "@/lib/client/pi-only-commerce"
import { runGhPayMembership } from "@/components/ghc/gh-pay-panel"
import { SurfaceIntro } from "@/components/ghc/ui/product-surface"
import { notificationSystem } from "@/lib/notifications"
import { FilterPanel } from "@/components/ghc/filtering/filter-panel"
import { FilterSummary } from "@/components/ghc/filtering/filter-summary"
import { matchesFilterQuery } from "@/lib/filtering/filter-utils"
import { celebrate } from "@/lib/success-moment"
import { PiPremiumSubscriptionCard } from "@/components/ghc/premium/pi-premium-subscription-card"

function emitMembershipActivated(tier: string, method: "pi" | "ghc" | "external") {
  // RUN524: callers reach this only after the authoritative status read confirmed the tier.
  try {
    const label = tier.toUpperCase()
    celebrate({
      kind: "membership",
      key: `membership:${tier}:${method}`,
      eyebrow: `${label} membership active`,
      title: `Welcome to ${label}.`,
      message: method === "pi"
        ? "Your Pi payment is confirmed and your plan is active."
        : method === "ghc"
          ? "Your GHC payment is confirmed and your plan is active."
          : "Your payment is confirmed and your plan is active.",
    })
  } catch { /* a celebration never blocks activation */ }
  try {
    notificationSystem.addNotification(
      "system",
      `${tier.toUpperCase()} membership active`,
      method === "pi"
        ? "Your Pi payment was confirmed and Premium is active on this account."
        : method === "ghc"
          ? "GHC membership is active. Utility balance was charged on the ledger."
          : "A verified payment is linked to the active membership on this account.",
      "👑",
      { category: "system", open: "membership", tier, method },
    )
  } catch { /* */ }
  try {
    window.dispatchEvent(new CustomEvent("ghc:wallet-synced"))
    window.dispatchEvent(new CustomEvent("ghc:wallet-refresh"))
    window.dispatchEvent(
      new CustomEvent("ghc:membership-activated", { detail: { tier, method } }),
    )
  } catch { /* */ }
}

/** Human labels + optional product deep-link (tab or settings section) */
const ENTITLEMENT_META: Partial<
  Record<
    EntitlementKey,
    {
      label: string
      /** Where to open in the app */
      link?: { kind: "tab"; id: string } | { kind: "settings"; section: string }
      icon?: "filter" | "users" | "message" | "store" | "chart" | "image" | "support" | "badge"
    }
  >
> = {
  badge_vip: { label: "VIP badge on profile", link: { kind: "tab", id: "profile" }, icon: "badge" },
  badge_vvip: { label: "VVIP badge on profile", link: { kind: "tab", id: "profile" }, icon: "badge" },
  discovery_advanced_filters: {
    label: "Advanced discovery filters",
    link: { kind: "tab", id: "discover" },
    icon: "filter",
  },
  discovery_priority: {
    label: "Priority in discovery",
    link: { kind: "tab", id: "discover" },
    icon: "filter",
  },
  matching_enhanced_controls: {
    label: "Enhanced matching controls",
    link: { kind: "tab", id: "matches" },
    icon: "users",
  },
  matching_advanced: {
    label: "Advanced matching tools",
    link: { kind: "tab", id: "matches" },
    icon: "users",
  },
  profile_customization: {
    label: "Profile customization",
    link: { kind: "tab", id: "profile" },
    icon: "image",
  },
  profile_premium_presentation: {
    label: "Premium profile presentation",
    link: { kind: "tab", id: "profile" },
    icon: "image",
  },
  boost_post: { label: "Post boosts", link: { kind: "tab", id: "feed" }, icon: "chart" },
  boost_profile: { label: "Profile boosts", link: { kind: "tab", id: "profile" }, icon: "badge" },
  story_analytics: { label: "Story analytics", link: { kind: "tab", id: "feed" }, icon: "chart" },
  marketplace_enhanced_visibility: {
    label: "Marketplace visibility boost",
    link: { kind: "tab", id: "discover" },
    icon: "store",
  },
  marketplace_advanced_tools: {
    label: "Advanced marketplace tools",
    link: { kind: "tab", id: "discover" },
    icon: "store",
  },
  community_premium_tools: {
    label: "Premium community tools",
    link: { kind: "tab", id: "communities" },
    icon: "users",
  },
  community_advanced: {
    label: "Advanced community capabilities",
    link: { kind: "tab", id: "communities" },
    icon: "users",
  },
  media_limits_elevated: {
    label: "Higher media limits",
    link: { kind: "tab", id: "profile" },
    icon: "image",
  },
  media_limits_max: {
    label: "Maximum media / storage limits",
    link: { kind: "tab", id: "profile" },
    icon: "image",
  },
  ghc_earning_boost: {
    label: "×1.5 activity earn multiplier (capped)",
    link: { kind: "settings", section: "rewards" },
    icon: "chart",
  },
  ghc_earning_boost_high: {
    label: "×2 activity earn multiplier (capped)",
    link: { kind: "settings", section: "rewards" },
    icon: "chart",
  },
  platform_fee_discount: {
    label: "Platform fee discount (up to 20% VVIP)",
    link: { kind: "settings", section: "wallet" },
    icon: "store",
  },
  analytics_advanced: {
    label: "Advanced analytics",
    link: { kind: "tab", id: "profile" },
    icon: "chart",
  },
  creator_business_tools: {
    label: "Creator / business tools",
    link: { kind: "tab", id: "profile" },
    icon: "store",
  },
  priority_support: {
    label: "Priority support",
    link: { kind: "settings", section: "help" },
    icon: "support",
  },
  exclusive_experiences: {
    label: "Exclusive experiences",
    link: { kind: "tab", id: "communities" },
    icon: "users",
  },
  storage_elevated: {
    label: "Elevated storage",
    link: { kind: "tab", id: "profile" },
    icon: "image",
  },
}

/** Top upgrades to highlight for Free users (not a long marketing list) */
const NEXT_UPGRADES_FOR_FREE: EntitlementKey[] = [
  "discovery_advanced_filters",
  "matching_enhanced_controls",
  "boost_post",
]

/** Complete member-facing entitlement register; keep every canonical key visible. */
const BENEFIT_LIBRARY_GROUPS: Array<{ label: string; keys: EntitlementKey[] }> = [
  { label: "Identity & profile", keys: ["badge_vip", "badge_vvip", "profile_customization", "profile_premium_presentation"] },
  { label: "Discovery & matching", keys: ["discovery_advanced_filters", "discovery_priority", "matching_enhanced_controls", "matching_advanced"] },
  { label: "Growth & earnings", keys: ["boost_post", "boost_profile", "story_analytics", "ghc_earning_boost", "ghc_earning_boost_high"] },
  { label: "Community & commerce", keys: ["marketplace_enhanced_visibility", "marketplace_advanced_tools", "community_premium_tools", "community_advanced", "platform_fee_discount"] },
  { label: "Creator & member care", keys: ["analytics_advanced", "creator_business_tools", "priority_support", "exclusive_experiences"] },
  { label: "Media & storage", keys: ["media_limits_elevated", "media_limits_max", "storage_elevated"] },
]

function entitlementAvailabilityLabel(key: EntitlementKey): string {
  const state = MEMBERSHIP_ENTITLEMENT_RELEASE_STATE[key]
  if (state === "available") return "Available now"
  if (state === "limited") return "Limited integration"
  return "Not enabled yet"
}

function entitlementComparisonValue(tier: MembershipTierId, key: EntitlementKey, availableLabel = "Included"): string {
  if (!MEMBERSHIP_PLANS[tier].entitlements.includes(key)) return "—"
  const state = MEMBERSHIP_ENTITLEMENT_RELEASE_STATE[key]
  if (state === "available") return availableLabel
  if (state === "limited") return `${availableLabel} · limited`
  return `${availableLabel} · not enabled yet`
}

function planFeatureAvailabilityLabel(key: MembershipPlanFeatureKey): string {
  const state = MEMBERSHIP_PLAN_FEATURE_RELEASE_STATE[key]
  if (state === "available") return "Available now"
  if (state === "limited") return "Limited integration"
  return "Not enabled yet"
}

function planFeatureComparisonValue(tier: MembershipTierId, key: MembershipPlanFeatureKey, value: string): string {
  return tier === "free" ? value : `${value} · ${planFeatureAvailabilityLabel(key)}`
}

function getPlanFeatureRows(tier: MembershipTierId): Array<{ key: MembershipPlanFeatureKey; label: string; value: string }> {
  const plan = MEMBERSHIP_PLANS[tier]
  const rows: Array<{ key: MembershipPlanFeatureKey; label: string; value: string }> = [
    { key: "media_limits", label: "Media limits", value: `${plan.mediaMaxPhotos} profile photos · ${plan.mediaMaxStoryMb} MB story media` },
  ]
  if (plan.dailyBoosts > 0) rows.push({ key: "daily_boosts", label: "Daily boosts", value: String(plan.dailyBoosts) })
  if (plan.ghcDailyEarnMultiplier > 1) rows.push({ key: "earning_multiplier", label: "GHC earning multiplier", value: `×${plan.ghcDailyEarnMultiplier} · capped` })
  if (plan.platformFeeDiscountPct > 0) rows.push({ key: "platform_fee_discount", label: "Platform fee discount", value: `${plan.platformFeeDiscountPct}% where eligible` })
  return rows
}

const TIER_ORDER: MembershipTierId[] = ["free", "vip", "vvip"]
const TIER_RANK: Record<MembershipTierId, number> = { free: 0, vip: 1, vvip: 2 }

function buildMembershipCompareRows(period: PaidMembershipMonths) {
  const free = MEMBERSHIP_PLANS.free
  const vip = MEMBERSHIP_PLANS.vip
  const vvip = MEMBERSHIP_PLANS.vvip
  const yesNo = (tier: MembershipTierId, key: EntitlementKey) => entitlementComparisonValue(tier, key)
  const price = (tier: "vip" | "vvip") => {
    const ghc = getMembershipGhcPrice(tier, period)
    const pi = getMembershipPiPrice(tier, period)
    return `${ghc.chargeGhc.toLocaleString()} GHC · ${pi.chargePi.toLocaleString()} π`
  }
  return [
    { key: "price", category: "Plan & value", label: `${period} paid month${period === 1 ? "" : "s"} + 1 bonus month`, free: "Free", vip: price("vip"), vvip: price("vvip") },
    { key: "badge", category: "Profile", label: "Profile membership badge", free: "None", vip: yesNo("vip", "badge_vip"), vvip: yesNo("vvip", "badge_vvip") },
    { key: "filters", category: "Discovery & matching", label: "Advanced discovery filters", free: "Standard", vip: yesNo("vip", "discovery_advanced_filters"), vvip: entitlementComparisonValue("vvip", "discovery_advanced_filters", "Included + priority") },
    { key: "matching", category: "Discovery & matching", label: "Matching controls", free: "Standard", vip: yesNo("vip", "matching_enhanced_controls"), vvip: entitlementComparisonValue("vvip", "matching_advanced", "Advanced") },
    { key: "boosts", category: "Growth & earnings", label: "Daily boosts", free: String(free.dailyBoosts), vip: planFeatureComparisonValue("vip", "daily_boosts", String(vip.dailyBoosts)), vvip: planFeatureComparisonValue("vvip", "daily_boosts", String(vvip.dailyBoosts)) },
    { key: "media", category: "Profile", label: "Profile photo limit", free: String(free.mediaMaxPhotos), vip: planFeatureComparisonValue("vip", "media_limits", String(vip.mediaMaxPhotos)), vvip: planFeatureComparisonValue("vvip", "media_limits", String(vvip.mediaMaxPhotos)) },
    { key: "stories", category: "Profile", label: "Story media limit", free: `${free.mediaMaxStoryMb} MB`, vip: planFeatureComparisonValue("vip", "media_limits", `${vip.mediaMaxStoryMb} MB`), vvip: planFeatureComparisonValue("vvip", "media_limits", `${vvip.mediaMaxStoryMb} MB`) },
    { key: "earn", category: "Growth & earnings", label: "Activity earning multiplier", free: "×1 · standard cap", vip: planFeatureComparisonValue("vip", "earning_multiplier", `×${vip.ghcDailyEarnMultiplier} · capped`), vvip: planFeatureComparisonValue("vvip", "earning_multiplier", `×${vvip.ghcDailyEarnMultiplier} · capped`) },
    { key: "fee", category: "Wallet & commerce", label: "Platform fee discount", free: "—", vip: planFeatureComparisonValue("vip", "platform_fee_discount", `${vip.platformFeeDiscountPct}%`), vvip: planFeatureComparisonValue("vvip", "platform_fee_discount", `${vvip.platformFeeDiscountPct}%`) },
    { key: "community", category: "Communities", label: "Premium community tools", free: "Core access", vip: yesNo("vip", "community_premium_tools"), vvip: entitlementComparisonValue("vvip", "community_advanced", "Advanced") },
    { key: "marketplace", category: "Wallet & commerce", label: "Marketplace tools", free: "Standard", vip: yesNo("vip", "marketplace_enhanced_visibility"), vvip: entitlementComparisonValue("vvip", "marketplace_advanced_tools", "Advanced") },
    { key: "creator", category: "Creator & business", label: "Creator / business tools", free: "Standard", vip: "—", vvip: yesNo("vvip", "creator_business_tools") },
    { key: "analytics", category: "Creator & business", label: "Advanced analytics", free: "—", vip: "—", vvip: yesNo("vvip", "analytics_advanced") },
    { key: "support", category: "Support", label: "Priority support", free: "Standard", vip: yesNo("vip", "priority_support"), vvip: yesNo("vvip", "priority_support") },
  ]
}

function openEntitlementLink(
  link?: { kind: "tab"; id: string } | { kind: "settings"; section: string }
) {
  if (!link) return
  try {
    if (link.kind === "tab") {
      window.dispatchEvent(new CustomEvent("ghc:navigate-tab", { detail: link.id }))
    } else {
      window.dispatchEvent(
        new CustomEvent("ghc:open-settings-section", { detail: { section: link.section } })
      )
    }
  } catch {
    /* */
  }
}

function formatUntil(ts?: number) {
  if (!ts) return "Active · no scheduled expiry"
  try {
    return `Active until ${new Date(ts).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    })}`
  } catch {
    return "Active"
  }
}

function EntitlementIcon({ name }: { name?: string }) {
  const cls = "mt-0.5 shrink-0 text-emerald-600"
  switch (name) {
    case "filter":
      return <Filter size={14} className={cls} />
    case "users":
      return <Users size={14} className={cls} />
    case "message":
      return <MessageCircle size={14} className={cls} />
    case "store":
      return <Store size={14} className={cls} />
    case "chart":
      return <BarChart3 size={14} className={cls} />
    case "image":
      return <ImageIcon size={14} className={cls} />
    case "support":
      return <Headphones size={14} className={cls} />
    case "badge":
      return <BadgeCheck size={14} className={cls} />
    default:
      return <Check size={14} className={cls} />
  }
}

export function PremiumMembershipScreen({ onBack }: { onBack: () => void }) {
  const { addToast } = useGHC()
  const [period, setPeriod] = useState<PaidMembershipMonths>(1)
  const [planSearch, setPlanSearch] = useState("")
  const [planTierFilter, setPlanTierFilter] = useState<"all" | MembershipTierId>("all")
  /** Method-scoped busy — never spin both Pi and GHC from one flag */
  const [busy, setBusy] = useState<{
    tier: MembershipTierId
    method: "pi" | "ghc"
  } | null>(null)

  const [confirmTier, setConfirmTier] = useState<Exclude<MembershipTierId, "free"> | null>(null)
  const [rolloutAcknowledged, setRolloutAcknowledged] = useState(false)
  const [successStatus, setSuccessStatus] = useState<MembershipStatus | null>(null)
  const confirmDialogRef = useDialogA11y<HTMLDivElement>(Boolean(confirmTier), busy ? undefined : () => setConfirmTier(null))
  const successDialogOpen = Boolean(successStatus && (successStatus.tier === "vip" || successStatus.tier === "vvip"))
  const successDialogRef = useDialogA11y<HTMLDivElement>(successDialogOpen, () => setSuccessStatus(null))
  const [expandedPlanBenefits, setExpandedPlanBenefits] = useState<Record<string, boolean>>({})
  const [membershipLifecycle, setMembershipLifecycle] = useState<Array<{
    id?: string
    eventType: "granted" | "renewed" | "tier_changed" | "expired" | "revoked" | "payment_linked"
    tier: MembershipTierId
    source: string
    createdAt: string
    expiresAt?: string
    previousExpiresAt?: string
  }>>([])
  const [membershipLifecycleState, setMembershipLifecycleState] = useState<"loading" | "ready" | "unavailable">("loading")
  const [showAllMembershipActivity, setShowAllMembershipActivity] = useState(false)
  const lifecycleRequestRef = useRef<AbortController | null>(null)
  const lifecycleRequestSequenceRef = useRef(0)
  const [refreshing, setRefreshing] = useState(false)
  const statusMessageTimerRef = useRef<number | null>(null)
  const purchaseInFlightRef = useRef(false)
  /** Authoritative status from /api/membership/status */
  const [serverStatus, setServerStatus] = useState<MembershipStatus | null>(null)
  const [serverStatusState, setServerStatusState] = useState<
    "loading" | "ready" | "stale" | "unavailable"
  >("loading")
  const membershipRequestRef = useRef<AbortController | null>(null)
  const membershipRequestSequenceRef = useRef(0)
  /** Last known good status for degraded fallback (survives async closure). */
  const lastKnownStatusRef = useRef<MembershipStatus | null>(null)

  // Prefer server entitlement over local-only cache. Lifecycle history is a
  // separate read-only stream so a history outage never changes access status.
  useEffect(() => {
    void refreshMembershipFromServer()
    void refreshMembershipLifecycle()
    const onWalletAuthChanged = (event: Event) => {
      const active = (event as CustomEvent<{ active?: boolean }>).detail?.active
      // Never carry a previous account's paid entitlement across wallet/session changes.
      membershipRequestSequenceRef.current += 1
      membershipRequestRef.current?.abort()
      membershipRequestRef.current = null
      lastKnownStatusRef.current = null
      setServerStatus(null)
      setServerStatusState("loading")
      setSuccessStatus(null)
      setRecoverHint(false)
      lifecycleRequestSequenceRef.current += 1
      lifecycleRequestRef.current?.abort()
      lifecycleRequestRef.current = null
      setMembershipLifecycle([])
      setShowAllMembershipActivity(false)
      setMembershipLifecycleState(active === false ? "unavailable" : "loading")
      if (active !== false) {
        void refreshMembershipFromServer()
        void refreshMembershipLifecycle()
      } else setServerStatusState("unavailable")
    }
    const onSessionResume = () => {
      if (document.visibilityState === "visible") {
        void refreshMembershipFromServer()
        void refreshMembershipLifecycle()
      }
    }
    window.addEventListener("ghc:wallet-auth-changed", onWalletAuthChanged)
    window.addEventListener("ghc:session-resume", onSessionResume)
    document.addEventListener("visibilitychange", onSessionResume)
    return () => {
      if (statusMessageTimerRef.current !== null) window.clearTimeout(statusMessageTimerRef.current)
      statusMessageTimerRef.current = null
      membershipRequestSequenceRef.current += 1
      membershipRequestRef.current?.abort()
      membershipRequestRef.current = null
      lifecycleRequestSequenceRef.current += 1
      lifecycleRequestRef.current?.abort()
      lifecycleRequestRef.current = null
      window.removeEventListener("ghc:wallet-auth-changed", onWalletAuthChanged)
      window.removeEventListener("ghc:session-resume", onSessionResume)
      document.removeEventListener("visibilitychange", onSessionResume)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- authoritative hydrate and session-bound refresh
  }, [])

  const [faqOpen, setFaqOpen] = useState<string | null>(null)
  const [view, setView] = useState<"cards" | "compare">("cards")
  const [compareCategory, setCompareCategory] = useState("All")
  const [isOffline, setIsOffline] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [recoverHint, setRecoverHint] = useState(false)
  const [recoverBusy, setRecoverBusy] = useState(false)

  // Server authority wins when present; never invent paid tier from local alone
  // Production membership display is fail-closed: only an authoritative server
  // entitlement may display VIP/VVIP. Local domain state is cache, never authority.
  const currentTier = (serverStatus?.tier || "free") as MembershipTierId
  // "ready" = fresh server confirmation; "stale" = last known good (server or domain) while refresh is degraded.
  // Both are usable for display and non-destructive CTAs. Purchases still re-validate on the server.
  const membershipAuthorityReady =
    (serverStatusState === "ready" || serverStatusState === "stale") && serverStatus !== null
  const compareRows = buildMembershipCompareRows(period)
  const compareCategories = ["All", ...Array.from(new Set(compareRows.map((row) => row.category)))]
  const visibleCompareRows = compareCategory === "All" ? compareRows : compareRows.filter((row) => row.category === compareCategory)
  const canPurchaseTier = (tier: MembershipTierId) => membershipAuthorityReady && tier !== "free" && TIER_RANK[tier] > TIER_RANK[currentTier]
  const visiblePlanTiers = TIER_ORDER.filter((tier) => {
    if (planTierFilter !== "all" && tier !== planTierFilter) return false
    const plan = MEMBERSHIP_PLANS[tier]
    return matchesFilterQuery(planSearch, plan.label, tier, ...plan.entitlements.map((key) => ENTITLEMENT_META[key]?.label || key))
  })
  // Display authority: paid status is never inferred from local cache.
  const authoritativeStatus = membershipAuthorityReady ? serverStatus : null
  const mapEntitlementToStatus = (
    e: Record<string, unknown>
  ): MembershipStatus => {
    const userId = typeof e.userId === "string" ? e.userId.trim() : ""
    const rawTier = typeof e.tier === "string" ? e.tier.toLowerCase() : ""
    if (!userId || !["free", "vip", "vvip"].includes(rawTier)) {
      throw new Error("MEMBERSHIP_STATUS_IDENTITY_OR_TIER_INVALID")
    }
    if (typeof e.active !== "boolean") {
      throw new Error("MEMBERSHIP_STATUS_ACTIVE_INVALID")
    }
    const tier = rawTier as MembershipTierId
    const expiresAt = e.expiresAt == null ? undefined : Number(e.expiresAt)
    if (tier !== "free" && (e.active !== true || !Number.isFinite(expiresAt) || Number(expiresAt) <= Date.now())) {
      throw new Error("MEMBERSHIP_STATUS_PAID_EXPIRY_INVALID")
    }
    return {
      userId,
      tier,
      active: e.active,
      startedAt: Number.isFinite(Number(e.startedAt)) && Number(e.startedAt) > 0 ? Number(e.startedAt) : undefined,
      expiresAt: expiresAt,
      billingPeriod:
        e.billingPeriod === "yearly" || e.billingPeriod === "monthly" || e.billingPeriod === "four_months" || e.billingPeriod === "eight_months"
          ? e.billingPeriod
          : undefined,
      source:
        e.source === "ghc" || e.source === "pi" || e.source === "external" || e.source === "admin" || e.source === "trial"
          ? (e.source as MembershipStatus["source"])
          : e.source === "verified_payment"
            ? "external"
            : "default",
      lastPurchaseTxId: e.purchaseRef ? String(e.purchaseRef) : undefined,
    } satisfies MembershipStatus
  }


  const applyDegradedMembershipStatus = (
    requestSequence: number,
    previous: MembershipStatus | null,
  ): { status: MembershipStatus | null; degraded: boolean } => {
    if (requestSequence !== membershipRequestSequenceRef.current) {
      return { status: null, degraded: false }
    }
    // Prefer last server-confirmed status over wiping the UI to "unavailable".
    if (previous) {
      lastKnownStatusRef.current = previous
      setServerStatus(previous)
      setServerStatusState("stale")
      return { status: previous, degraded: true }
    }
    setServerStatus(null)
    setServerStatusState("unavailable")
    return { status: null, degraded: false }
  }

  const refreshMembershipFromServer = async (
    _fallbackTier?: MembershipTierId
  ): Promise<{ status: MembershipStatus | null; degraded: boolean }> => {
    const requestSequence = ++membershipRequestSequenceRef.current
    membershipRequestRef.current?.abort()
    const controller = new AbortController()
    membershipRequestRef.current = controller
    // Only a previously server-confirmed status may be retained during a transient outage.
    // Browser-local membership cache is never promoted into the display authority path.
    const previousStatus = lastKnownStatusRef.current
    try {
      const headers: Record<string, string> = {}
      try {
        const { IdentityService } = await import("@/lib/identity/identity-service")
        Object.assign(headers, IdentityService.getAuthHeaders?.() || {})
      } catch {
        /* */
      }
      const timeout = window.setTimeout(() => controller.abort(), 8_000)
      let res: Response
      try {
        res = await fetch("/api/membership/status", {
          headers,
          cache: "no-store",
          credentials: "include",
          signal: controller.signal,
        })
      } finally {
        window.clearTimeout(timeout)
      }
      if (requestSequence !== membershipRequestSequenceRef.current || controller.signal.aborted) return { status: null, degraded: false }
      if (!res.ok) {
        return applyDegradedMembershipStatus(requestSequence, previousStatus)
      }
      const data = await res.json().catch(() => ({}))
      if (requestSequence !== membershipRequestSequenceRef.current || controller.signal.aborted) return { status: null, degraded: false }
      if (!data?.ok || !data?.entitlement || typeof data.entitlement !== "object") {
        return applyDegradedMembershipStatus(requestSequence, previousStatus)
      }
      const e = data.entitlement as Record<string, unknown>
      let mapped: MembershipStatus
      try {
        mapped = mapEntitlementToStatus(e)
      } catch {
        return applyDegradedMembershipStatus(requestSequence, previousStatus)
      }
      const mem = getBoundDomainServices()?.membership as {
        activate?: (i: unknown) => Promise<unknown>
      } | null
      // Sync local domain cache from server authority (paid only — never invent VIP)
      if (mapped.tier === "vip" || mapped.tier === "vvip") {
        // The local domain cache is an optional presentation optimization. A
        // cache failure must never turn a valid server entitlement into an outage.
        try {
          await mem?.activate?.({
            tier: mapped.tier,
            billingPeriod: mapped.billingPeriod || "monthly",
            source: e.source === "pi" ? "external" : e.source || "external",
            purchaseTxId: e.purchaseRef,
            durationMs:
              e.expiresAt && e.startedAt
                ? Math.max(0, Number(e.expiresAt) - Number(e.startedAt))
                : undefined,
          })
        } catch { /* authoritative status below remains valid */ }
      }
      if (requestSequence !== membershipRequestSequenceRef.current || controller.signal.aborted) return { status: null, degraded: false }
      lastKnownStatusRef.current = mapped
      setServerStatus(mapped)
      setServerStatusState("ready")
      return { status: mapped, degraded: false }
    } catch {
      return applyDegradedMembershipStatus(requestSequence, previousStatus)
    } finally {
      if (membershipRequestRef.current === controller) membershipRequestRef.current = null
    }
  }

  const refreshMembershipLifecycle = async () => {
    const requestSequence = ++lifecycleRequestSequenceRef.current
    lifecycleRequestRef.current?.abort()
    const controller = new AbortController()
    lifecycleRequestRef.current = controller
    try {
      const headers: Record<string, string> = {}
      try {
        const { IdentityService } = await import("@/lib/identity/identity-service")
        Object.assign(headers, IdentityService.getAuthHeaders?.() || {})
      } catch { /* cookie session remains supported */ }
      const timeout = window.setTimeout(() => controller.abort(), 8_000)
      let response: Response
      try {
        response = await fetch("/api/membership/lifecycle", {
          headers,
          cache: "no-store",
          credentials: "include",
          signal: controller.signal,
        })
      } finally {
        window.clearTimeout(timeout)
      }
      if (requestSequence !== lifecycleRequestSequenceRef.current || controller.signal.aborted) return
      if (!response.ok) throw new Error("MEMBERSHIP_LIFECYCLE_UNAVAILABLE")
      const data = await response.json().catch(() => ({}))
      if (requestSequence !== lifecycleRequestSequenceRef.current || controller.signal.aborted) return
      if (!data?.ok || !Array.isArray(data.items)) throw new Error("MEMBERSHIP_LIFECYCLE_INVALID")
      const allowedEvents = new Set(["granted", "renewed", "tier_changed", "expired", "revoked", "payment_linked"])
      const allowedTiers = new Set(["free", "vip", "vvip"])
      const items = data.items.flatMap((item: Record<string, unknown>) => {
        if (!item || typeof item !== "object" || !allowedEvents.has(String(item.eventType)) || !allowedTiers.has(String(item.tier))) return []
        if (typeof item.createdAt !== "string" || !Number.isFinite(Date.parse(item.createdAt))) return []
        const safeId = typeof item.id === "string" && item.id.length <= 128 && !/[\u0000-\u001f\u007f]/.test(item.id) ? item.id : undefined
        return [{
          id: safeId,
          eventType: item.eventType as "granted" | "renewed" | "tier_changed" | "expired" | "revoked" | "payment_linked",
          tier: item.tier as MembershipTierId,
          source: typeof item.source === "string" ? item.source.trim().slice(0, 32) : "unknown",
          createdAt: item.createdAt,
          expiresAt: typeof item.expiresAt === "string" && Number.isFinite(Date.parse(item.expiresAt)) ? item.expiresAt : undefined,
          previousExpiresAt: typeof item.previousExpiresAt === "string" && Number.isFinite(Date.parse(item.previousExpiresAt)) ? item.previousExpiresAt : undefined,
        }]
      }).slice(0, 20)
      setMembershipLifecycle(items)
      setMembershipLifecycleState("ready")
    } catch {
      if (requestSequence === lifecycleRequestSequenceRef.current && !controller.signal.aborted) {
        setMembershipLifecycle([])
        setMembershipLifecycleState("unavailable")
      }
    } finally {
      if (lifecycleRequestRef.current === controller) lifecycleRequestRef.current = null
    }
  }

  const handleRefreshMembership = async () => {
    if (refreshing) return
    setRefreshing(true)
    let refreshed = false
    let degraded = false
    try {
      const result = await refreshMembershipFromServer()
      const next = result.status
      refreshed = next !== null
      degraded = result.degraded
      if (next && !degraded) {
        addToast(
          next.tier === "free"
            ? "Membership is Free"
            : `${MEMBERSHIP_PLANS[next.tier].label} is active`,
          "success"
        )
      } else if (next && degraded) {
        addToast(
          `Showing last confirmed ${MEMBERSHIP_PLANS[next.tier].label} status — live check is temporarily limited`,
          "info"
        )
      } else {
        addToast("Membership status is temporarily unavailable", "error")
      }
    } finally {
      setRefreshing(false)
      setStatusMsg(
        refreshed
          ? degraded
            ? "Showing last confirmed status"
            : "Status refreshed"
          : "Membership status unavailable"
      )
      if (statusMessageTimerRef.current !== null) window.clearTimeout(statusMessageTimerRef.current)
      statusMessageTimerRef.current = window.setTimeout(() => {
        statusMessageTimerRef.current = null
        setStatusMsg(null)
      }, 2400)
    }
  }

  const recoverMembershipPurchase = async () => {
    if (recoverBusy) return
    setRecoverBusy(true)
    setStatusMsg("Recovering paid membership…")
    try {
      const headers: Record<string, string> = { Accept: "application/json" }
      try {
        const { IdentityService } = await import("@/lib/identity/identity-service")
        Object.assign(headers, IdentityService.getAuthHeaders?.() || {})
      } catch { /* */ }
      const res = await fetchWithTimeout("/api/membership/reconcile", {
        method: "POST",
        timeoutMs: 25_000,
        credentials: "include",
        headers,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data?.ok === false) {
        addToast(String(data?.error || "Could not recover membership right now"), "error")
        return
      }
      const statusResult = await refreshMembershipFromServer()
      const confirmed = statusResult.status
      if (data.recovered) {
        const recoveredTier = data.entitlement?.tier
        if (statusResult.degraded || !confirmed?.active || (confirmed.tier !== "vip" && confirmed.tier !== "vvip") || (recoveredTier && confirmed.tier !== recoveredTier)) {
          setRecoverHint(true)
          addToast("The recovery record was found, but the active tier is not yet confirmed. Refresh again; do not pay twice.", "info")
          return
        }
        setRecoverHint(false)
        addToast("Membership recovered and confirmed from payment history", "success")
        const recoveredMethod = confirmed.source === "ghc" ? "ghc" : confirmed.source === "pi" ? "pi" : "external"
        emitMembershipActivated(confirmed.tier, recoveredMethod)
        try {
          window.dispatchEvent(new CustomEvent("ghc:wallet-synced", { detail: { reason: "membership-recover" } }))
          window.dispatchEvent(new CustomEvent("ghc:wallet-refresh", { detail: { reason: "membership-recover" } }))
        } catch { /* */ }
      } else {
        setRecoverHint(false)
        addToast("No orphaned purchase found — status is already authoritative", "info")
      }
    } catch {
      addToast("Recovery failed — try again shortly", "error")
    } finally {
      setRecoverBusy(false)
      setStatusMsg(null)
    }
  }

  const purchaseWithPiCoin = async (tier: MembershipTierId) => {
    if (!membershipAuthorityReady) {
      addToast("Confirm membership status before purchasing to prevent a duplicate charge.", "info")
      void handleRefreshMembership()
      return
    }
    if (tier === "free" || tier === currentTier) return
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      addToast("You are offline. Membership activation needs a connection.", "info")
      return
    }
    setBusy({ tier, method: "pi" })
    try {
      const piPeriod = period === 1 ? "monthly" : period === 4 ? "four_months" : period === 8 ? "eight_months" : "yearly"
      const ok = await runGhPayMembership(tier as "vip" | "vvip", piPeriod, (msg, type) => {
        const t =
          type === "error" || type === "success" || type === "info" ? type : "info"
        addToast(msg, t)
      })
      if (ok) {
        setConfirmTier(null)
        // Server grants on complete/fulfill; poll status until paid tier appears or retries exhaust
        let result = await refreshMembershipFromServer(tier)
        let next = result.status
        for (let i = 0; i < 3 && (!next || next.tier === "free"); i++) {
          await new Promise((r) => setTimeout(r, 800 + i * 400))
          result = await refreshMembershipFromServer(tier)
          next = result.status
        }
        if (next && next.active && next.tier === tier) {
          setSuccessStatus(next)
          addToast(`${MEMBERSHIP_PLANS[next.tier].label} is active`, "success")
          emitMembershipActivated(next.tier, "pi")
        } else {
              setRecoverHint(true)
          addToast(
            "Payment received. Membership activation is finishing — tap Refresh or Recover purchase if Premium is not shown yet. You will not be charged again.",
            "info"
          )
        }
      }
    } finally {
      setBusy(null)
    }
  }

  const purchaseWithGhcCoin = async (tier: MembershipTierId) => {
    if (!membershipAuthorityReady) {
      addToast("Confirm membership status before purchasing to prevent a duplicate charge.", "info")
      void handleRefreshMembership()
      return
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      addToast("You are offline. Membership activation needs a connection.", "info")
      return
    }
    if (tier === "free" || tier === currentTier) return
    setBusy({ tier, method: "ghc" })
    try {
      const mem = getBoundDomainServices()?.membership
      if (!mem?.purchaseWithGhc) {
        addToast("Membership purchase unavailable offline", "error")
        return
      }
      const result = await mem.purchaseWithGhc(tier, period)
      if (result.ok) {
        setConfirmTier(null)
        const statusResult = await refreshMembershipFromServer(tier)
        const next = statusResult.status
        const already = Boolean((result as { alreadyActive?: boolean }).alreadyActive)
        if (next && next.active && next.tier === tier) {
          if (!already) setSuccessStatus(next)
          addToast(`${MEMBERSHIP_PLANS[tier].label} is active`, "success")
          if (!already) emitMembershipActivated(tier, "ghc")
        } else {
          // A successful spend response is not a client-side entitlement grant.
          // Never show activation success until the authoritative status read agrees.
          setRecoverHint(true)
          addToast(
            "Payment was accepted, but membership activation is not yet confirmed. Refresh status or recover the purchase; do not pay again.",
            "info",
          )
        }
      } else {
        const err = result.error || "Purchase failed"
        addToast(err, "error")
        if (/insufficient/i.test(err)) {
          // Nudge user toward wallet without inventing balance
          try {
            window.dispatchEvent(new CustomEvent("ghc:navigate-tab", { detail: { tab: "wallet" } }))
          } catch { /* */ }
        }
      }
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Purchase failed", "error")
    } finally {
      setBusy(null)
    }
  }

  const purchase = async (tier: MembershipTierId, method: "pi" | "ghc" = "ghc") => {
    if (confirmTier && !rolloutAcknowledged) {
      addToast("Review the benefit rollout statuses and acknowledge them before purchasing.", "info")
      return
    }
    if (!membershipAuthorityReady) {
      addToast("Confirm membership status before purchasing to prevent a duplicate charge.", "info")
      void handleRefreshMembership()
      return
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      addToast("You are offline. Membership activation needs a connection.", "info")
      return
    }
    if (tier === "free" || tier === currentTier) return
    // One membership purchase at a time across BOTH payment methods: a π and a GHC
    // purchase for the same account must never overlap (duplicate-charge protection).
    if (purchaseInFlightRef.current) return
    purchaseInFlightRef.current = true
    try {
      setStatusMsg(method === "pi" ? "Opening Pi payment…" : "Processing GHC membership…")
      if (method === "pi") {
        await purchaseWithPiCoin(tier)
        return
      }
      await purchaseWithGhcCoin(tier)
    } finally {
      purchaseInFlightRef.current = false
    }
  }

  // Close success sheet on back navigation cleanup
  useEffect(() => {
    return () => setSuccessStatus(null)
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    const sync = () => setIsOffline(!navigator.onLine)
    sync()
    window.addEventListener("online", sync)
    window.addEventListener("offline", sync)
    return () => {
      window.removeEventListener("online", sync)
      window.removeEventListener("offline", sync)
    }
  }, [])

  return (
    <div id="gh-membership-root" className="gh-world-membership gh-membership-shell relative flex h-full min-h-0 flex-col bg-background text-foreground" data-gh-module="membership">
      <header className="gh-page-header-slim flex shrink-0 items-center gap-2 border-b border-border/50 bg-card/95 px-2.5 py-1 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          className="gh-hit-44 gh-icon-btn flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"
          aria-label="Back"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="text-[15px] font-bold leading-tight tracking-tight text-foreground">Membership</h1>
          <p className="text-[11px] leading-tight text-muted-foreground">
            Current:{" "}
            <span className="font-semibold text-emerald-700 dark:text-emerald-300">
              {serverStatusState === "loading"
                ? "Checking…"
                : serverStatusState === "unavailable"
                  ? "Status unavailable"
                  : MEMBERSHIP_PLANS[currentTier].label}
            </span>
            {serverStatusState === "stale" ? (
              <span className="text-muted-foreground"> · last confirmed</span>
            ) : null}
            {(serverStatusState === "ready" || serverStatusState === "stale") && serverStatus?.expiresAt ? (
              <span className="text-muted-foreground"> · {formatUntil(serverStatus.expiresAt)}</span>
            ) : null}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleRefreshMembership()}
          disabled={refreshing}
          className="inline-flex min-h-10 items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-[11px] font-semibold text-muted-foreground shadow-sm transition hover:bg-muted/80 disabled:opacity-60"
          aria-label="Refresh membership status from server"
          aria-busy={refreshing}
        >
          {refreshing ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
              Refreshing…
            </>
          ) : (
            "Refresh"
          )}
        </button>
      </header>
      <SurfaceIntro
        kicker="Premium"
        title="Upgrade on this screen only"
        body="Pay VIP / VVIP with π or GHC here — not from Wallet. Profile boosts and other tools live under Settings → Account & economy."
        tone="emerald"
      />


      <div className="sr-only" role="status" aria-live="polite">
        {statusMsg || (refreshing ? "Refreshing membership status" : "")}
      </div>
      {isOffline ? (
        <div
          className="mx-3 mt-2 rounded-[1.25rem] border border-amber-300/80 bg-amber-50 px-3.5 py-2.5 shadow-sm dark:border-amber-900 dark:bg-amber-950/50"
          role="status"
        >
          Offline — plan details stay visible. Activation and payment need a connection.
        </div>
      ) : null}

      <div
        className="gh-premium-membership-content min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-3 py-3 scrollbar-hide [-webkit-overflow-scrolling:touch] touch-pan-y"
        style={{ paddingBottom: "var(--gh-screen-bottom-inset)" }}
      >
      <PiPremiumSubscriptionCard />
      {recoverHint ? (
        <div className="mx-3 mt-2 rounded-[1.25rem] border border-border/60 bg-card px-3.5 py-2.5 shadow-sm">
          <p className="text-[11px] leading-snug text-muted-foreground">
            Paid with Pi but still on Free? Recovery reads server payment history and restores
            entitlement without a second charge.
          </p>
          <button
            type="button"
            disabled={recoverBusy}
            onClick={() => void recoverMembershipPurchase()}
            className="mt-2 min-h-10 w-full rounded-xl border border-emerald-500/40 bg-emerald-50 px-3 text-xs font-bold text-emerald-900 disabled:opacity-50 dark:bg-emerald-950/40 dark:text-emerald-100"
          >
            {recoverBusy ? "Recovering…" : "Recover purchase"}
          </button>
        </div>
      ) : null}

        {serverStatusState === "loading" && !serverStatus ? (
          <MembershipScreenSkeleton />
        ) : null}

        {/* STATUS zone — presentation of existing status only */}
        <div className="mb-3 gh-card px-3 py-3">
          <p className="gh-type-meta font-bold uppercase tracking-wide text-muted-foreground">Status</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex min-h-8 items-center rounded-full px-3 py-1 text-[12px] font-bold ${
                (serverStatusState === "ready" || serverStatusState === "stale") && authoritativeStatus?.active && currentTier !== "free"
                  ? "bg-emerald-600 text-white"
                  : serverStatusState === "unavailable" || busy
                    ? "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-100"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {busy
                ? "Purchase in progress"
                : serverStatusState === "loading"
                  ? "Checking membership…"
                  : serverStatusState === "unavailable"
                    ? "Status unavailable"
                    : authoritativeStatus?.active && currentTier !== "free"
                      ? `${MEMBERSHIP_PLANS[currentTier].label}${serverStatusState === "stale" ? " (last confirmed)" : " active"}`
                      : "Free membership"}
            </span>
            {serverStatusState === "unavailable" ? (
              <span className="text-[11px] text-muted-foreground">
                Live check failed and no prior status is cached. Tap Refresh — purchases stay blocked until status is confirmed.
              </span>
            ) : serverStatusState === "stale" ? (
              <span className="text-[11px] text-muted-foreground" role="status">
                Showing your last server-confirmed plan. Refresh before relying on a current access change.
              </span>
            ) : null}
            {authoritativeStatus?.source === "trial" || (authoritativeStatus as { lifecycle?: string } | null)?.lifecycle === "trial" ? (
              <span className="text-[11px] text-muted-foreground">
                Welcome trial{authoritativeStatus?.expiresAt ? ` · ends ${formatUntil(authoritativeStatus.expiresAt)}` : ""}
              </span>
            ) : authoritativeStatus?.expiresAt ? (
              <span className="text-[11px] text-muted-foreground">{formatUntil(authoritativeStatus.expiresAt)}</span>
            ) : null}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            Membership is separate from verification and reputation. <strong className="text-foreground">Verification ≠ VIP.</strong> Access follows your confirmed membership.
          </p>
        </div>

        {membershipAuthorityReady && currentTier !== "free" && authoritativeStatus?.expiresAt ? (
          <div className="mb-3 rounded-[1.25rem] border border-violet-200/70 bg-violet-50/80 px-3.5 py-3 dark:border-violet-900/70 dark:bg-violet-950/25">
            <p className="text-[11px] font-black uppercase tracking-wide text-violet-800 dark:text-violet-200">Prepaid membership</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              This plan does not auto-renew. Premium access ends at the confirmed expiry time. If a verified renewal completes within 72 hours after expiry, the paid term can continue from the previous expiry; premium features remain paused during any gap.
            </p>
          </div>
        ) : null}
        {membershipAuthorityReady && currentTier === "free" && authoritativeStatus?.expiresAt && authoritativeStatus.billingPeriod && Date.now() >= authoritativeStatus.expiresAt && Date.now() - authoritativeStatus.expiresAt <= 72 * 60 * 60 * 1000 ? (
          <div className="mb-3 rounded-[1.25rem] border border-amber-300/70 bg-amber-50/90 px-3.5 py-3 dark:border-amber-900 dark:bg-amber-950/30">
            <p className="text-[11px] font-black uppercase tracking-wide text-amber-900 dark:text-amber-100">Renewal continuity window</p>
            <p className="mt-1 text-[11px] leading-relaxed text-amber-950/80 dark:text-amber-100/80">
              Your previous prepaid term has ended. Renew within the 72-hour continuity window to preserve the original term boundary. Premium access is paused until the new payment is verified; no grace access is being granted.
            </p>
          </div>
        ) : null}

        <section className="mb-3 rounded-[1.25rem] border border-border/60 bg-card px-3.5 py-3 shadow-sm" aria-labelledby="membership-activity-title">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p id="membership-activity-title" className="text-[10px] font-black uppercase tracking-[0.12em] text-muted-foreground">Membership activity</p>
              <p className="mt-0.5 text-[12px] font-semibold text-foreground">Verified account history</p>
            </div>
            <button type="button" onClick={() => void refreshMembershipLifecycle()} className="min-h-9 rounded-full border border-border px-3 text-[10px] font-bold text-muted-foreground hover:bg-muted/60">Refresh</button>
          </div>
          {membershipLifecycleState === "loading" ? (
            <p className="mt-3 text-[11px] text-muted-foreground">Loading verified membership activity…</p>
          ) : membershipLifecycleState === "unavailable" ? (
            <p className="mt-3 text-[11px] text-muted-foreground">Membership activity is temporarily unavailable. Your access status is checked separately.</p>
          ) : membershipLifecycle.length === 0 ? (
            <div className="mt-3 rounded-xl border border-dashed border-border px-3 py-3">
              <p className="text-[11px] text-muted-foreground">No verified membership changes are available for this account yet. Your Free access remains available.</p>
              <button type="button" onClick={() => { setView("cards"); window.requestAnimationFrame(() => document.getElementById("membership-plans-title")?.scrollIntoView({ behavior: "smooth", block: "start" })) }} className="mt-2 min-h-9 rounded-full border border-border px-3 text-[11px] font-bold text-foreground hover:bg-muted/60">Explore membership plans</button>
            </div>
          ) : (
            <ol className="mt-3 space-y-2.5">
              {membershipLifecycle.slice(0, showAllMembershipActivity ? 20 : 5).map((item, index) => (
                <li key={item.id || `${item.eventType}-${item.createdAt}-${index}`} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-black text-foreground">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-bold text-foreground">
                      {item.eventType === "granted" ? "Membership activated" : item.eventType === "renewed" ? "Membership renewed" : item.eventType === "tier_changed" ? "Membership tier changed" : item.eventType === "expired" ? "Membership expired" : item.eventType === "revoked" ? "Membership access revoked" : "Payment linked to membership"}
                    </span>
                    <span className="block text-[10px] text-muted-foreground">{item.tier.toUpperCase()} · {new Date(item.createdAt).toLocaleString()} · {item.source === "unknown" ? "verified record" : item.source.replace(/[_-]+/g, " ")}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
          {membershipLifecycleState === "ready" && membershipLifecycle.length > 5 ? (
            <button
              type="button"
              onClick={() => setShowAllMembershipActivity((value) => !value)}
              className="mt-3 min-h-9 rounded-full border border-border px-3 text-[11px] font-bold text-foreground hover:bg-muted/60"
              aria-expanded={showAllMembershipActivity}
            >
              {showAllMembershipActivity ? "Show recent activity" : `View all ${membershipLifecycle.length} events`}
            </button>
          ) : null}
        </section>

        {membershipAuthorityReady ? (
          <div className="mb-3 rounded-[1.25rem] border border-border/60 bg-card px-3.5 py-3 shadow-sm">
            <p className="text-[10px] font-black uppercase tracking-[0.12em] text-muted-foreground">Membership path</p>
            <p className="mt-1 text-[13px] font-bold text-foreground">{currentTier === "free" ? "Stay Free or choose tools you genuinely need" : currentTier === "vip" ? "VIP is active — compare VVIP only if its additional tools matter" : "VVIP is active — your highest membership tier"}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{currentTier === "free" ? "Core GreenHaven access stays free. Upgrade only when you need more." : currentTier === "vip" ? "Your VIP benefits are active. Compare VVIP for expanded creator and business tools." : "You have the highest tier. Membership does not affect reputation or verification."}</p>
          </div>
        ) : null}

        {/* What you have now / next upgrades (Free-focused) */}
        {membershipAuthorityReady && currentTier === "free" && (
          <div className="mb-3 rounded-[1.25rem] border border-emerald-100/90 bg-emerald-50/80 px-3.5 py-3.5 shadow-sm dark:border-emerald-900 dark:bg-emerald-950/30">
            <p className="text-sm font-bold text-foreground">What matters next</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              On Free you already have full social access. These are the upgrades people use most —
              not a long sales list.
            </p>
            <ul className="mt-2 space-y-1.5">
              {NEXT_UPGRADES_FOR_FREE.map((key) => {
                const meta = ENTITLEMENT_META[key]
                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => openEntitlementLink(meta?.link)}
                      className="flex w-full items-center gap-2 rounded-xl bg-white/80 px-2.5 py-2 text-left text-[12px] font-medium text-foreground dark:bg-card/80"
                    >
                      <EntitlementIcon name={meta?.icon} />
                      <span className="min-w-0 flex-1">{meta?.label || key}</span>
                      <span className="text-[10px] font-bold text-emerald-700">VIP+</span>
                      <ChevronRight size={14} className="text-muted-foreground" />
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {/* Current plan — product-tier presentation */}
        {authoritativeStatus?.active && (
          <div
            className={`mb-3 overflow-hidden rounded-[1.25rem] border shadow-[var(--gh-card-shadow)] ${
              currentTier === "vvip"
                ? "border-amber-300/70 bg-amber-50/45 dark:border-amber-800/70 dark:bg-amber-950/20"
                : currentTier === "vip"
                  ? "border-emerald-300/70 bg-emerald-50/45 dark:border-emerald-800/70 dark:bg-emerald-950/20"
                  : "border-border bg-card"
            }`}
          >
            <div className="flex items-start justify-between gap-2 px-4 pt-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Your membership
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xl font-black text-foreground">
                  <Crown
                    size={20}
                    className={
                      currentTier === "vvip"
                        ? "text-amber-600"
                        : currentTier === "vip"
                          ? "text-emerald-700"
                          : "text-muted-foreground"
                    }
                  />
                  {MEMBERSHIP_PLANS[currentTier].label}
                </p>
                {authoritativeStatus?.expiresAt ? (
                  <p className="mt-1 text-[12px] font-semibold text-muted-foreground">
                    {authoritativeStatus.source === "trial" || (authoritativeStatus as { lifecycle?: string }).lifecycle === "trial"
                      ? `Welcome trial · ends ${formatUntil(authoritativeStatus.expiresAt)}`
                      : `Membership ${formatUntil(authoritativeStatus.expiresAt)}`}
                  </p>
                ) : (
                  <p className="mt-1 text-[12px] text-muted-foreground">{currentTier === "free" ? "Free access · upgrade anytime" : "Complimentary membership · no scheduled expiry"}</p>
                )}
                {authoritativeStatus?.startedAt && currentTier !== "free" ? (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Member since {new Date(authoritativeStatus.startedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                  </p>
                ) : null}
                {authoritativeStatus?.expiresAt && currentTier !== "free" ? (
                  <p className="mt-1 text-[11px] font-semibold text-foreground">
                    {Math.max(0, Math.ceil((authoritativeStatus.expiresAt - Date.now()) / 86_400_000))} days remaining · no automatic renewal
                  </p>
                ) : null}
                {(authoritativeStatus?.billingPeriod || authoritativeStatus?.source) && currentTier !== "free" ? (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {authoritativeStatus?.billingPeriod === "yearly"
                      ? "12 paid months + 1 bonus month"
                      : authoritativeStatus?.billingPeriod === "eight_months"
                        ? "8 paid months + 1 bonus month"
                        : authoritativeStatus?.billingPeriod === "four_months"
                          ? "4 paid months + 1 bonus month"
                          : authoritativeStatus?.billingPeriod === "monthly"
                            ? "1 paid month + 1 bonus month"
                            : null}
                    {authoritativeStatus?.billingPeriod && authoritativeStatus?.source ? " · " : null}
                    {(authoritativeStatus as { source?: string } | null)?.source === "pi"
                      ? "Paid with π"
                      : (authoritativeStatus as { source?: string } | null)?.source === "external"
                        ? "External payment"
                        : (authoritativeStatus as { source?: string } | null)?.source === "ghc"
                        ? "Paid with GHC"
                        : (authoritativeStatus as { source?: string } | null)?.source === "admin"
                          ? "Granted by admin"
                          : (authoritativeStatus as { source?: string } | null)?.source === "trial"
                            ? "Trial access"
                            : null}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextView = currentTier === "vvip" ? "compare" : "cards"
                  const target = currentTier === "vip" ? "membership-plan-vvip" : currentTier === "vvip" ? "membership-compare-title" : "membership-plan-vip"
                  setView(nextView)
                  window.requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "center" }))
                }}
                className="shrink-0 rounded-full bg-foreground px-3.5 py-2 text-[12px] font-bold text-background"
              >
                {currentTier === "free" ? "Explore plans" : currentTier === "vip" ? "Explore VVIP" : "Compare benefits"}
              </button>
            </div>
            <div className="px-4 pb-4 pt-3">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                Your benefits
              </p>
              <ul className="space-y-1.5">
                {getPlanFeatureRows(currentTier).map((feature) => (
                  <li key={feature.key} className="flex flex-wrap items-center gap-2 text-[12px] font-medium text-foreground">
                    <Check size={14} className="shrink-0 text-muted-foreground" strokeWidth={2.5} />
                    <span className="min-w-0 flex-1">{feature.label}: {feature.value}</span>
                    <span className="text-[10px] font-semibold text-muted-foreground">{planFeatureAvailabilityLabel(feature.key)}</span>
                  </li>
                ))}
                {MEMBERSHIP_PLANS[currentTier].entitlements.slice(0, 8).map((key) => {
                  const meta = ENTITLEMENT_META[key]
                  return (
                    <li key={key} className="flex flex-wrap items-center gap-2 text-[12px] font-medium text-foreground">
                      <EntitlementIcon name={meta?.icon} />
                      <span className="min-w-0 flex-1">{meta?.label || key}</span>
                      <span className="text-[10px] font-semibold text-muted-foreground">{entitlementAvailabilityLabel(key)}</span>
                    </li>
                  )
                })}
              </ul>
              <p className="mt-3 text-center text-[10px] font-semibold text-muted-foreground">
                Free → VIP → VVIP · compare plans below
              </p>
            </div>
          </div>
        )}

                <p id="membership-compare-title" className="mb-2 px-0.5 text-[12px] font-bold text-foreground">
          Compare Free → VIP → VVIP
        </p>

        {/* Subscription duration and transparent discount policy */}
        <div className="mb-2 grid grid-cols-2 gap-1 rounded-[1.25rem] border border-border/60 bg-card p-1 shadow-sm sm:grid-cols-4" role="group" aria-label="Prepaid membership term duration">
          {([
            { months: 1 as const, label: "1 month", discount: "No discount" },
            { months: 4 as const, label: "4 months", discount: "5% off" },
            { months: 8 as const, label: "8 months", discount: "10% off" },
            { months: 12 as const, label: "12 months", discount: "20% off" },
          ]).map((option) => (
            <button
              key={option.months}
              type="button"
              aria-pressed={period === option.months}
              onClick={() => setPeriod(option.months)}
              className={`rounded-xl px-2 py-2 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${period === option.months ? "bg-[var(--gh-green)] text-white" : "text-muted-foreground"}`}
            >
              <span className="block">{option.label}</span>
              <span className="mt-0.5 block text-[10px] font-medium opacity-90">{option.discount}</span>
            </button>
          ))}
        </div>
        <p className="mb-3 px-1 text-[10px] text-muted-foreground">
          Every plan includes one free bonus month. Discounts apply to paid months only. GHC is the authoritative in-app utility balance.
        </p>

        {/* View toggle */}
        <div
          className="mb-3 flex gap-1 rounded-[1.25rem] border border-border/60 bg-card p-1 shadow-sm"
          role="tablist"
          aria-label="Plan layout"
          onKeyDown={(event) => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return
            event.preventDefault()
            const nextView = event.key === "Home" ? "cards" : event.key === "End" ? "compare" : view === "cards" ? "compare" : "cards"
            setView(nextView)
            document.getElementById(`membership-tab-${nextView}`)?.focus()
          }}
        >
          <button
            id="membership-tab-cards"
            type="button"
            role="tab"
            aria-selected={view === "cards"}
            aria-controls="membership-panel-cards"
            tabIndex={view === "cards" ? 0 : -1}
            onClick={() => setView("cards")}
            className={`flex-1 rounded-xl py-1.5 text-[11px] font-bold ${
              view === "cards" ? "bg-muted text-foreground" : "text-muted-foreground"
            }`}
          >
            Plans
          </button>
          <button
            id="membership-tab-compare"
            type="button"
            role="tab"
            aria-selected={view === "compare"}
            aria-controls="membership-panel-compare"
            tabIndex={view === "compare" ? 0 : -1}
            onClick={() => setView("compare")}
            className={`flex-1 rounded-xl py-1.5 text-[11px] font-bold ${
              view === "compare" ? "bg-muted text-foreground" : "text-muted-foreground"
            }`}
          >
            Compare side-by-side
          </button>
        </div>

        {view === "compare" ? (
          <div id="membership-panel-compare" role="tabpanel" aria-labelledby="membership-tab-compare" tabIndex={0} className="mb-8">
          <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Filter comparison categories">
            {compareCategories.map((category) => (
              <button key={category} type="button" onClick={() => setCompareCategory(category)} aria-pressed={compareCategory === category} className={`shrink-0 rounded-full border px-3 py-2 text-[11px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${compareCategory === category ? "border-emerald-600 bg-emerald-600 text-white" : "border-border bg-card text-muted-foreground hover:bg-muted"}`}>
                {category}
              </button>
            ))}
          </div>
          <div className="overflow-x-auto rounded-[1.25rem] border border-border/60 bg-card shadow-[var(--gh-card-shadow)]">
            <table className="w-full min-w-[320px] border-collapse text-left text-[11px]">
              <caption className="sr-only">Comparison of Free, VIP and VVIP membership benefits and selected-term prices</caption>
              <thead className="sticky top-0 z-10 bg-card">
                <tr className="border-b border-border">
                  <th className="sticky left-0 bg-card px-2 py-2.5 font-bold text-muted-foreground">
                    Feature
                  </th>
                  {TIER_ORDER.map((t) => (
                    <th
                      key={t}
                      className={`px-2 py-2.5 text-center font-bold ${
                        membershipAuthorityReady && currentTier === t ? "text-emerald-700" : "text-foreground"
                      }`}
                    >
                      {MEMBERSHIP_PLANS[t].label}
                      {membershipAuthorityReady && currentTier === t ? (
                        <span className="mt-0.5 block text-[10px] font-semibold uppercase">You</span>
                      ) : null}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleCompareRows.map((row) => (
                  <tr key={row.key} className="border-b border-border/60">
                    <td className="sticky left-0 bg-card px-2 py-2 font-medium text-muted-foreground">
                      {row.label}
                    </td>
                    <td className="px-2 py-2 text-center text-foreground">{row.free}</td>
                    <td className="px-2 py-2 text-center text-foreground">{row.vip}</td>
                    <td className="px-2 py-2 text-center text-foreground">{row.vvip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-border px-3 py-2 text-[10px] text-muted-foreground">
              {visibleCompareRows.length} of {compareRows.length} comparison rows · scroll horizontally on small screens.
            </p>
          </div>
          </div>
        ) : (
          /* Full-width vertical stack — every plan scrolls with the page (no clipped horizontal cards) */
          <div id="membership-panel-cards" role="tabpanel" aria-labelledby="membership-tab-cards" tabIndex={0} className="flex flex-col gap-4">
            <h2 id="membership-plans-title" className="sr-only">Available membership plans</h2>
            <FilterPanel
              title="Explore membership tiers"
              description="Find a plan by tier or benefit. Filters change this list only; they never change active entitlements or purchase eligibility."
              resultCount={visiblePlanTiers.length}
              activeCount={Number(planTierFilter !== "all") + Number(Boolean(planSearch.trim()))}
              persistentContent={<div className="relative block">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <GHCSearchField  enterKeyHint="search" value={planSearch} onChange={(event) => setPlanSearch(event.target.value.slice(0, 80))} placeholder="Search benefits, tools or tier…" aria-label="Search membership plans and benefits" aria-describedby="membership-plan-result-count" maxLength={80} className="min-h-10 w-full rounded-xl border border-border bg-background pl-9 pr-10 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40" />
                {planSearch ? <button type="button" onClick={() => setPlanSearch("")} className="absolute right-2 top-1/2 min-h-8 -translate-y-1/2 rounded-full px-2 text-[10px] font-bold text-muted-foreground hover:bg-muted" aria-label="Clear plan search">Clear</button> : null}
              </div>}
            >
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Membership tier filter">
                {(["all", ...TIER_ORDER] as const).map((tier) => (
                  <button key={tier} type="button" aria-pressed={planTierFilter === tier} onClick={() => setPlanTierFilter(tier)} className={`min-h-9 rounded-full px-3 text-[10px] font-bold transition ${planTierFilter === tier ? "bg-emerald-700 text-white" : "border border-border bg-background text-muted-foreground hover:text-foreground"}`}>
                    {tier === "all" ? "All tiers" : MEMBERSHIP_PLANS[tier].label}
                  </button>
                ))}
              </div>
              <FilterSummary
                items={[
                  ...(planTierFilter !== "all" ? [{ id: "tier", label: `Tier: ${MEMBERSHIP_PLANS[planTierFilter].label}`, onRemove: () => setPlanTierFilter("all") }] : []),
                  ...(planSearch.trim() ? [{ id: "search", label: `Search: ${planSearch.trim()}`, onRemove: () => setPlanSearch("") }] : []),
                ]}
                onClearAll={() => { setPlanTierFilter("all"); setPlanSearch("") }}
                ariaLabel="Active membership filters"
              />
            </FilterPanel>
            <p id="membership-plan-result-count" className="px-1 text-[11px] text-muted-foreground" role="status" aria-live="polite">
              {visiblePlanTiers.length} of {TIER_ORDER.length} membership plans match. Scroll to review benefits and limits.
            </p>
            {visiblePlanTiers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border px-4 py-8 text-center">
                <p className="text-sm font-semibold text-foreground">No membership tier matches those filters.</p>
                <p className="mt-1 text-xs text-muted-foreground">Try a shorter benefit search or clear the tier filter.</p>
                <button type="button" onClick={() => { setPlanSearch(""); setPlanTierFilter("all") }} className="mt-3 min-h-10 rounded-full bg-foreground px-4 text-xs font-bold text-background">Clear all filters</button>
              </div>
            ) : null}
            {visiblePlanTiers.map((tier) => {
              const plan = MEMBERSHIP_PLANS[tier]
              const isCurrent = membershipAuthorityReady && currentTier === tier
              const price = tier === "free" ? 0 : getMembershipGhcPrice(tier, period).chargeGhc
              const pricing = tier === "free" ? null : getMembershipGhcPrice(tier, period)
              const accent =
                tier === "vvip"
                  ? "border-amber-200/80 from-amber-50/80 to-card dark:from-amber-950/20"
                  : tier === "vip"
                    ? "border-emerald-200 from-emerald-50/80 to-card dark:from-emerald-950/20"
                    : "border-border from-card to-card"
              const ring = isCurrent ? "ring-2 ring-emerald-500" : ""

              return (
                <article
                  key={tier}
                  id={`membership-plan-${tier}`}
                  aria-current={isCurrent ? "true" : undefined}
                  className={`w-full rounded-[1.25rem] border bg-card p-4 sm:p-5 shadow-[var(--gh-card-shadow)] ${accent} ${ring}`}
                >
                  <div className="mb-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {tier === "vvip" ? (
                          <Crown size={18} className="text-amber-700" />
                        ) : tier === "vip" ? (
                          <Sparkles size={18} className="text-emerald-600" />
                        ) : (
                          <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">
                            F
                          </span>
                        )}
                        <div>
                          <h2 className="text-[20px] font-bold leading-tight text-foreground">{plan.label}</h2>
                          {isCurrent && (
                            <span className="mt-0.5 inline-block rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                              Current
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="inline-flex items-center gap-1 text-lg font-bold text-foreground">
                          {price === 0 ? (
                            "Free"
                          ) : (
                            <>
                              <GhcCoinIcon size={20} />
                              {price} GHC
                            </>
                          )}
                        </p>
                        {price > 0 ? (
                          <div className="text-[10px] text-muted-foreground">
                            <p>{period} paid month{period === 1 ? "" : "s"} · {pricing?.discountPct || 0}% discount · {period + 1} months access</p>
                            <p>Pi option: {getMembershipPiPrice(tier as "vip" | "vvip", period as PaidMembershipMonths).chargePi} π</p>
                          </div>
                        ) : (
                          <p className="text-[10px] text-muted-foreground">Always included</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Badge preview */}
                  <div className="mt-2 flex items-center gap-2 rounded-xl border border-border/60 bg-background/80 px-2.5 py-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-[11px] font-bold">
                      You
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-semibold text-foreground">Profile badge</p>
                      <p className="text-[11px] text-muted-foreground">
                        {tier === "free" ? "No plan badge" : tier === "vip" ? "VIP badge" : "VVIP badge"}
                      </p>
                    </div>
                  </div>

                  <ul className="mt-3 space-y-1.5">
                    {getPlanFeatureRows(tier).map((feature) => (
                      <li key={feature.key} className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
                        <Check size={14} className="shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1">{feature.label}: {feature.value}</span>
                        <span className="text-[10px] font-semibold">{planFeatureAvailabilityLabel(feature.key)}</span>
                      </li>
                    ))}
                  </ul>
                  <ul id={`membership-benefits-${tier}`} className="mt-2 space-y-1.5">
                    {(expandedPlanBenefits[tier] ? plan.entitlements : plan.entitlements.slice(0, 5)).map((key) => {
                      const meta = ENTITLEMENT_META[key]
                      const label = meta?.label || key
                      const clickable = !!meta?.link && MEMBERSHIP_ENTITLEMENT_RELEASE_STATE[key] !== "not_enabled"
                      return (
                        <li key={key}>
                          {clickable ? (
                            <button
                              type="button"
                              onClick={() => openEntitlementLink(meta?.link)}
                              className="flex w-full items-start gap-2 rounded-lg py-0.5 text-left text-[13px] text-foreground transition hover:bg-muted/60"
                            >
                              <EntitlementIcon name={meta?.icon} />
                              <span className="min-w-0 flex-1 underline-offset-2 hover:underline">
                                {label}
                              </span>
                              <ChevronRight size={14} className="mt-0.5 shrink-0 text-muted-foreground" />
                            </button>
                          ) : (
                            <span className="flex items-start gap-2 text-[14px] text-muted-foreground">
                              <Check size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                              {label}
                            </span>
                          )}
                          <span className="ml-6 inline-flex w-fit rounded-full border border-border/70 bg-muted/50 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            {entitlementAvailabilityLabel(key)}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                  {plan.entitlements.length > 5 ? (
                    <button
                      type="button"
                      aria-expanded={Boolean(expandedPlanBenefits[tier])}
                      aria-controls={`membership-benefits-${tier}`}
                      onClick={() =>
                        setExpandedPlanBenefits((m) => ({
                          ...m,
                          [tier]: !m[tier],
                        }))
                      }
                      className="mt-2 text-[12px] font-semibold text-emerald-700 dark:text-emerald-300"
                    >
                      {expandedPlanBenefits[tier]
                        ? "Show less"
                        : `View all benefits (${plan.entitlements.length})`}
                    </button>
                  ) : null}

                  {tier !== "free" && !isCurrent && (
                    <div className="mt-4">
                      <button
                        type="button"
                        disabled={!canPurchaseTier(tier) || isOffline}
                        onClick={() => { setRolloutAcknowledged(false); setConfirmTier(tier) }}
                        className="w-full min-h-12 rounded-full bg-[var(--gh-green)] py-3 text-sm font-black tracking-wide text-white shadow-md transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                      >
                        {!membershipAuthorityReady ? "Confirm account status first" : TIER_RANK[tier] < TIER_RANK[currentTier] ? `${plan.label} is below your current tier` : isOffline ? "Connect to continue" : `Review ${plan.label}`}
                      </button>
                      {TIER_RANK[tier] < TIER_RANK[currentTier] ? <p className="mt-1.5 text-center text-[10px] text-muted-foreground">Your active {MEMBERSHIP_PLANS[currentTier].label} plan already includes a higher tier of access.</p> : null}
                    </div>
                  )}
                  {isCurrent && (
                    <p className="mt-3 text-center text-[11px] font-semibold text-emerald-700">
                      {authoritativeStatus?.expiresAt ? `Prepaid access ${formatUntil(authoritativeStatus.expiresAt)}` : "Complimentary access · no scheduled expiry"}
                    </p>
                  )}
                </article>
              )
            })}
          </div>
        )}

        <section className="mt-5 space-y-3" aria-labelledby="membership-benefit-library-title">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 id="membership-benefit-library-title" className="text-[14px] font-black text-foreground">Complete benefit library</h2>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">Every advertised membership privilege, its tier coverage and its real release status — including benefits still being built.</p>
            </div>
            <span className="shrink-0 rounded-full border border-border px-2.5 py-1 text-[10px] font-bold text-muted-foreground">{BENEFIT_LIBRARY_GROUPS.reduce((total, group) => total + group.keys.length, 0)} benefits</span>
          </div>
          {BENEFIT_LIBRARY_GROUPS.map((group) => (
            <section key={group.label} className="overflow-hidden rounded-2xl border border-border/70 bg-card" aria-label={group.label}>
              <div className="flex items-center justify-between border-b border-border/60 px-3 py-2.5">
                <h3 className="text-[11px] font-black text-foreground">{group.label}</h3>
                <span className="text-[10px] text-muted-foreground">{group.keys.length} benefits</span>
              </div>
              <ul className="divide-y divide-border/50">
                {group.keys.map((key) => {
                  const meta = ENTITLEMENT_META[key]
                  const releaseState = MEMBERSHIP_ENTITLEMENT_RELEASE_STATE[key]
                  const available = releaseState === "available"
                  const includedIn = TIER_ORDER.filter((tier) => MEMBERSHIP_PLANS[tier].entitlements.includes(key))
                  return (
                    <li key={key} className="flex items-start gap-3 px-3 py-3">
                      <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${available ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`} aria-hidden="true">
                        {available ? <Check size={14} /> : <Sparkles size={14} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-bold text-foreground">{meta?.label || key}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {TIER_ORDER.map((tier) => {
                            const included = includedIn.includes(tier)
                            return <span key={tier} className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${included ? "bg-muted text-foreground" : "border border-border/60 text-muted-foreground/60"}`}>{MEMBERSHIP_PLANS[tier].label}{included ? " · included" : " · —"}</span>
                          })}
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${available ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : releaseState === "limited" ? "bg-amber-500/10 text-amber-800 dark:text-amber-300" : "bg-muted text-muted-foreground"}`}>{entitlementAvailabilityLabel(key)}</span>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
          <p className="text-[10px] leading-relaxed text-muted-foreground">A tier can include a planned privilege before its destination feature is released. Only “Available now” benefits are represented as currently usable; your community role and other security permissions still apply.</p>
        </section>

        {/* FAQ */}
        <div className="mt-4 rounded-[1.25rem] border border-border/60 bg-card p-3.5 shadow-[var(--gh-card-shadow)]">
          <p className="text-[12px] font-bold text-foreground">Membership FAQ</p>
          {(
            [
              {
                id: "trial",
                q: "What is the welcome trial?",
                a: "New accounts may receive time-based VVIP then VIP access calculated from account creation time. Refreshing the app does not reset the trial.",
              },
              {
                id: "verify",
                q: "Is VIP the same as verification?",
                a: "No. Verification means authenticity. VIP/VVIP is a membership entitlement and never replaces verification.",
              },
              {
                id: "pay",
                q: "How do I pay?",
                a: "In the Pi Browser, upgrades prefer Pay with π (User-to-App). Offline Studio can use available GHC from your wallet. Card billing is not used.",
              },
              {
                id: "cancel",
                q: "Can I stay on Free?",
                a: "Yes. Free keeps core social access. You can review VIP/VVIP anytime without pressure.",
              },
              {
                id: "renewal",
                q: "Does membership renew automatically?",
                a: "No. VIP and VVIP are prepaid one-time terms. There are no recurring charges; choose whether to purchase another term before or after expiry.",
              },
              {
                id: "expiry",
                q: "What happens when membership expires?",
                a: "Premium access pauses at the confirmed expiry time. A verified renewal completed within 72 hours can preserve the original term boundary, but there is no premium access during the gap.",
              },
            ] as const
          ).map((item) => (
            <div key={item.id} className="mt-2 border-t border-border pt-2">
              <button
                type="button"
                id={`membership-faq-trigger-${item.id}`}
                onClick={() => setFaqOpen((v) => (v === item.id ? null : item.id))}
                className="flex min-h-11 w-full items-center justify-between gap-2 text-left text-[14px] font-semibold text-foreground"
                aria-expanded={faqOpen === item.id}
                aria-controls={`membership-faq-panel-${item.id}`}
              >
                {item.q}
                <span className="text-muted-foreground">{faqOpen === item.id ? "−" : "+"}</span>
              </button>
              {faqOpen === item.id && (
                <p id={`membership-faq-panel-${item.id}`} role="region" aria-labelledby={`membership-faq-trigger-${item.id}`} className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{item.a}</p>
              )}
            </div>
          ))}
        </div>

        {/* Explicit end spacer so last FAQ / plan actions clear device chrome & home indicator */}
        <div className="h-8 shrink-0" aria-hidden="true" />
      </div>

      {/* Honest confirm — no countdown / fake scarcity */}
      {confirmTier && (
        <div ref={confirmDialogRef} tabIndex={-1} className="absolute inset-0 z-40 flex items-end bg-black/40 sm:items-center sm:justify-center" role="dialog" aria-modal="true" aria-label="Confirm membership">
          <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[1.25rem] border border-border/50 bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[1.25rem]">
            <h3 className="text-base font-bold text-foreground">
              Confirm {MEMBERSHIP_PLANS[confirmTier].label}
            </h3>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {period} paid month{period === 1 ? "" : "s"} · one bonus month · prepaid term
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {isMainnetClient() ? "Review the Pi payment price below, then choose the payment method. This is a one-time prepaid purchase for " : "Review the two separate payment prices below, then choose one payment method. This is a one-time prepaid purchase for "}{period} paid month{period === 1 ? "" : "s"} plus one bonus month ({period + 1} months of access). The Pi amount is a separate catalog price, not a conversion of GHC. Benefits activate only after the server verifies payment and confirms the entitlement. This does not change verification or reputation.
            </p>
            <div className={isMainnetClient() ? "mt-3 grid grid-cols-1 gap-2" : "mt-3 grid grid-cols-2 gap-2"}>
              {!isMainnetClient() ? (<div className="rounded-xl border border-border bg-muted/40 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">GHC price</p>
                <p className="mt-1 text-lg font-black text-foreground">{getMembershipGhcPrice(confirmTier, period).chargeGhc.toLocaleString()} GHC</p>
                <p className="text-[10px] text-muted-foreground">List {getMembershipGhcPrice(confirmTier, period).listPriceGhc.toLocaleString()} · save {getMembershipGhcPrice(confirmTier, period).discountGhc.toLocaleString()} ({getMembershipGhcPrice(confirmTier, period).discountPct}%)</p>
              </div>) : null}
              <div className="rounded-xl border border-border bg-muted/40 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Pi price</p>
                <p className="mt-1 text-lg font-black text-foreground">{getMembershipPiPrice(confirmTier, period).chargePi.toLocaleString()} π</p>
                <p className="text-[10px] text-muted-foreground">List {getMembershipPiPrice(confirmTier, period).listPricePi.toLocaleString()} · save {getMembershipPiPrice(confirmTier, period).discountPi.toLocaleString()} π</p>
              </div>
            </div>
            <p className="mt-3 text-[10px] font-semibold text-muted-foreground">All plan privileges and their current rollout status</p>
            <ul className="mt-1 max-h-40 space-y-1 overflow-y-auto rounded-xl bg-muted/50 px-3 py-2">
              {MEMBERSHIP_PLANS[confirmTier].entitlements.map((key) => (
                <li key={key} className="flex flex-wrap items-center gap-2 text-[11px] text-foreground">
                  <Check size={12} className="text-muted-foreground" />
                  <span className="min-w-0 flex-1">{ENTITLEMENT_META[key]?.label || key}</span>
                  <span className="text-[10px] font-semibold text-muted-foreground">{entitlementAvailabilityLabel(key)}</span>
                </li>
              ))}
              {getPlanFeatureRows(confirmTier).map((feature) => (
                <li key={feature.key} className="flex flex-wrap items-center gap-2 text-[11px] text-foreground">
                  <Check size={12} className="text-muted-foreground" />
                  <span className="min-w-0 flex-1">{feature.label}: {feature.value}</span>
                  <span className="text-[10px] font-semibold text-muted-foreground">{planFeatureAvailabilityLabel(feature.key)}</span>
                </li>
              ))}
            </ul>
            <label className="mt-3 flex items-start gap-2 rounded-xl border border-amber-300/70 bg-amber-50/70 px-3 py-2.5 text-[10px] leading-relaxed text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
              <input
                type="checkbox"
                checked={rolloutAcknowledged}
                onChange={(event) => setRolloutAcknowledged(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-700"
              />
              <span>I have reviewed the rollout status of every listed privilege. I understand that only benefits marked “Available now” are currently usable; limited and not-yet-enabled benefits are not promised as active today.</span>
            </label>
            <div className="mt-3 rounded-xl border border-border/70 bg-muted/40 px-3 py-2.5">
              <p className="text-[11px] font-bold text-foreground">Your prepaid term</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{period} paid month{period === 1 ? "" : "s"} + 1 bonus month = {period + 1} months of access. No automatic renewal or future charge is scheduled.</p>
              <p className="mt-1 text-[10px] text-muted-foreground">Membership activates after payment confirmation. If access is delayed, refresh or recover — do not pay again.</p>
            </div>
            <p className="mt-3 text-[11px] font-semibold text-muted-foreground">Payment methods</p>
            <div className="mt-2 flex flex-col gap-2">
              {isPiPaymentsAvailable() ? (
                <button
                  type="button"
                  disabled={isOffline || Boolean(busy) || !rolloutAcknowledged}
                  aria-busy={busy?.tier === confirmTier && busy?.method === "pi"}
                  onClick={() => void purchase(confirmTier, "pi")}
                  className="gh-btn gh-btn-primary flex min-h-11 w-full items-center justify-center gap-2 disabled:pointer-events-none disabled:opacity-60"
                >
                  {busy?.tier === confirmTier && busy?.method === "pi" ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden />
                  ) : null}
                  Pay with π · {getMembershipPiPrice(confirmTier, period).chargePi.toLocaleString()} π
                </button>
              ) : (
                <p className="rounded-xl bg-muted/50 px-3 py-2 text-[11px] text-muted-foreground">
                  Pay with π is available in the Pi Browser after GH Pay is configured.
                </p>
              )}
<<<<<<< HEAD
              {!isMainnetClient() ? (<button
                type="button"
                disabled={isOffline || Boolean(busy) || !rolloutAcknowledged}
                aria-busy={busy?.tier === confirmTier && busy?.method === "ghc"}
                onClick={() => void purchase(confirmTier, "ghc")}
                className="gh-btn gh-btn-secondary flex min-h-11 w-full items-center justify-center gap-2 disabled:pointer-events-none disabled:opacity-60"
              >
                {busy?.tier === confirmTier && busy?.method === "ghc" ? (
                  <Loader2 size={16} className="animate-spin" aria-hidden />
                ) : null}
                Pay with GHC · {getMembershipGhcPrice(confirmTier, period).chargeGhc.toLocaleString()} GHC
              </button>) : null}
=======
              {!isMainnetClient() ? (
                <button
                  type="button"
                  disabled={isOffline || Boolean(busy) || !rolloutAcknowledged}
                  aria-busy={busy?.tier === confirmTier && busy?.method === "ghc"}
                  onClick={() => void purchase(confirmTier, "ghc")}
                  className="gh-btn gh-btn-secondary flex min-h-11 w-full items-center justify-center gap-2 disabled:pointer-events-none disabled:opacity-60"
                >
                  {busy?.tier === confirmTier && busy?.method === "ghc" ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden />
                  ) : null}
                  Pay with GHC · {getMembershipGhcPrice(confirmTier, period).chargeGhc.toLocaleString()} GHC
                </button>
              ) : null}
>>>>>>> 141106ae367eede1215316f0f70be2f9b8d2bcd0
              <button
                type="button"
                onClick={() => setConfirmTier(null)}
                disabled={Boolean(busy)}
                className="gh-btn gh-btn-secondary min-h-11 w-full disabled:opacity-60"
              >
                Cancel
              </button>
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">
              Entitlement is granted by the server after payment is verified — the app never self-assigns VIP/VVIP.
            </p>
          </div>
        </div>
      )}

      {/* Post-purchase confirmation — only after server-confirmed VIP/VVIP */}
      {successStatus &&
        (successStatus.tier === "vip" || successStatus.tier === "vvip") && (
        <div
          ref={successDialogRef}
          tabIndex={-1}
          className="absolute inset-0 z-50 flex items-end bg-black/45 sm:items-center sm:justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="membership-success-title"
        >
          <div className="relative w-full max-w-md overflow-hidden rounded-t-[1.25rem] border border-emerald-200/80 bg-card p-5 shadow-2xl dark:border-emerald-800 sm:mb-8 sm:rounded-[1.25rem]">
            {/* Brief celebratory accent — respects reduced motion */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-emerald-400/20 via-emerald-300/10 to-transparent"
              aria-hidden
            />
            <div className="relative flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--gh-green)] text-white shadow-lg shadow-emerald-700/25 motion-safe:scale-100">
                <Sparkles size={22} aria-hidden />
              </span>
              <div>
                <h3
                  id="membership-success-title"
                  className="text-base font-bold text-foreground"
                >
                  {successStatus.tier === "vvip" ? "VVIP is active" : "VIP is active"}
                </h3>
                <p className="text-[12px] font-medium text-emerald-700 dark:text-emerald-300">
                  {successStatus.expiresAt
                    ? `Your membership is active until ${formatUntil(successStatus.expiresAt)}.`
                    : "Your membership is active."}
                </p>
              </div>
            </div>
            <p className="relative mt-3 text-[12px] text-muted-foreground">
              Membership confirmed. Each benefit below shows whether it is available now, limited, or not yet enabled.
            </p>
            <ul className="relative mt-3 max-h-48 space-y-1 overflow-y-auto">
              {MEMBERSHIP_PLANS[successStatus.tier].entitlements.map((key) => {
                const meta = ENTITLEMENT_META[key]
                const canOpen = Boolean(meta?.link) && MEMBERSHIP_ENTITLEMENT_RELEASE_STATE[key] !== "not_enabled"
                return (
                  <li key={key}>
                    {canOpen ? (
                      <button
                        type="button"
                        onClick={() => {
                          openEntitlementLink(meta?.link)
                          setSuccessStatus(null)
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-[12px] font-medium text-foreground hover:bg-muted"
                      >
                        <EntitlementIcon name={meta?.icon} />
                        <span className="min-w-0 flex-1">{meta?.label || key}</span>
                        <span className="text-[10px] font-semibold text-muted-foreground">{entitlementAvailabilityLabel(key)}</span>
                        <ChevronRight size={14} className="text-muted-foreground" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-[12px] text-muted-foreground">
                        <EntitlementIcon name={meta?.icon} />
                        <span className="min-w-0 flex-1">{meta?.label || key}</span>
                        <span className="text-[10px] font-semibold">{entitlementAvailabilityLabel(key)}</span>
                      </div>
                    )}
                  </li>
                )
              })}
              {getPlanFeatureRows(successStatus.tier).map((feature) => (
                <li key={feature.key} className="flex flex-wrap items-center gap-2 rounded-xl px-2 py-1.5 text-[12px] text-muted-foreground">
                  <span className="min-w-0 flex-1">{feature.label}: {feature.value}</span>
                  <span className="text-[10px] font-semibold">{planFeatureAvailabilityLabel(feature.key)}</span>
                </li>
              ))}
            </ul>
            <div className="relative mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setSuccessStatus(null)}
                className="gh-btn gh-btn-primary w-full min-h-11"
              >
                Done
              </button>
              <button
                type="button"
                onClick={() => setSuccessStatus(null)}
                className="gh-btn gh-btn-secondary w-full min-h-11"
              >
                View membership
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
