import { MEMBERSHIP_TIER_ENTITLEMENTS, type EntitlementKey, type MembershipTierId } from "@/lib/membership-entitlement-catalog"
import { PREMIUM_SERVICE_ENTITLEMENTS, type PremiumServiceAccess, type PremiumServiceEntitlement } from "@/lib/premium-service-catalog"
import { supabaseRest } from "@/lib/server/supabase/rest-client"
import { getMembershipBenefitSnapshot } from "@/lib/server/membership/benefit-snapshot"

type SubscriptionRow = { status?: string; provider?: string; provider_service_id?: string | null; current_period_end?: string | null; trial_end?: string | null; verified_at?: string | null; entitlement_keys?: unknown }
const isoFuture = (v: unknown, now: number) => typeof v === "string" && Number.isFinite(Date.parse(v)) && Date.parse(v) > now
function validPremiumKeys(value: unknown): PremiumServiceEntitlement[] {
  if (!Array.isArray(value)) return []
  const allowed = new Set<string>(PREMIUM_SERVICE_ENTITLEMENTS)
  return [...new Set(value.filter((v): v is PremiumServiceEntitlement => typeof v === "string" && allowed.has(v)))]
}

/**
 * Merges (never replaces) existing Free/VIP/VVIP membership privileges with a
 * separately verified Premium service subscription. Premium expiry cannot
 * downgrade or erase membership. A missing table/DB fails closed for Premium.
 */
export async function resolveUnifiedEntitlements(userId: string) {
  const membership = await getMembershipBenefitSnapshot(userId)
  if (!membership.ok) return { ok: false as const, error: membership.error }
  const baseTier = membership.snapshot.tier as MembershipTierId
  const base = new Set<EntitlementKey>(MEMBERSHIP_TIER_ENTITLEMENTS[baseTier])
  const now = Date.now()
  const q = new URLSearchParams({ select: "status,provider,provider_service_id,current_period_end,trial_end,verified_at,entitlement_keys", user_id: `eq.${userId}`, service_key: "eq.greenhaven_premium", order: "created_at.desc", limit: "1" })
  const result = await supabaseRest<SubscriptionRow[]>(`premium_service_subscriptions?${q.toString()}`, { timeoutMs: 9000, maxResponseBytes: 64 * 1024 })
  if (!result.ok) return { ok: true as const, membership: membership.snapshot, premium: { active: false, status: "unavailable" as const, periodEnd: null, entitlements: [] as PremiumServiceEntitlement[] }, entitlements: [...base] }
  const row = result.data?.[0]
  const status = String(row?.status || "inactive").toLowerCase()
  const validWindow = isoFuture(row?.current_period_end, now) || (status === "trialing" && isoFuture(row?.trial_end, now))
  const verified = Boolean(row?.verified_at && Number.isFinite(Date.parse(row.verified_at)) && Date.parse(row.verified_at) <= now + 60_000)
  const serviceMatches = row?.provider === "admin_comp" || (row?.provider === "pi_subscription_v1" && row.provider_service_id === "573")
  const active = Boolean(row && verified && serviceMatches && ["active", "trialing"].includes(status) && validWindow)
  const premiumKeys = active ? validPremiumKeys(row?.entitlement_keys) : []
  const premium: PremiumServiceAccess = { active, status: active ? (status as "active" | "trialing") : row ? (status === "canceled" || status === "cancelled" ? "expired" : "inactive") : "inactive", periodEnd: row?.current_period_end || row?.trial_end || null, entitlements: premiumKeys }
  return { ok: true as const, membership: membership.snapshot, premium, entitlements: [...base, ...premiumKeys] }
}
