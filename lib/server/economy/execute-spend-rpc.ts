/**
 * Canonical transport for the durable GHC spend RPC.
 *
 * This module does not authenticate callers or decide the amount/reference.
 * Routes must derive userId from their verified server auth context and bind
 * amount/reference to their server-owned catalog/order before calling it.
 */
import { readGhcServerEnv } from "@/lib/server/economy/env"
import { parseGhcSpendRpcResult } from "@/lib/server/economy/spend-rpc-contract"
import { isMainnetDeployment, isPiOnlyCommerceEnabled } from "@/lib/server/economy/pi-only-commerce"


const MAINNET_PI_ONLY_BLOCKED_GHC_EVENTS = new Set([
  "MARKETPLACE_PURCHASE", "MEMBERSHIP_PURCHASE", "LISTING_FEE_PURCHASE",
  "DIGITAL_PRODUCT_PURCHASE", "SERVICE_PURCHASE", "PREMIUM_UPGRADE_PURCHASE",
  "COMMUNITY_MEMBERSHIP_PURCHASE", "MESSAGING_PREMIUM", "COMMUNITY_CREATE_FEE",
  "MARKETPLACE_LISTING_FEE", "PLATFORM_PURCHASE",
  "boost", "boost_post", "boost_profile", "boost_listing", "feed_spotlight",
  "community_tools_month", "creator_studio_day", "membership_vip_monthly",
  "membership_vvip_monthly", "membership_vip_four_months", "membership_vvip_four_months",
  "membership_vip_eight_months", "membership_vvip_eight_months",
  "membership_vip_yearly", "membership_vvip_yearly", "marketplace", "other_capped",
])

export type AuthoritativeSpendRpcInput = {
  userId: string
  amount: number
  referenceId: string
  reason: string
  sourceEvent: string
}

export type AuthoritativeSpendRpcResult = {
  ok: boolean
  idempotent?: boolean
  tx?: unknown
  error?: string
}

export async function executeGhcSpendRpc(
  input: AuthoritativeSpendRpcInput,
  options: { transportError?: string } = {},
): Promise<AuthoritativeSpendRpcResult> {
  const transportError = options.transportError || "SPEND_RPC_FAILED"
  const userId = String(input.userId || "").trim()
  const referenceId = String(input.referenceId || "").trim()
  if (!userId || !referenceId || !Number.isFinite(input.amount) || input.amount <= 0) {
    return { ok: false, error: "INVALID_SPEND_BINDING" }
  }

  const sourceEvent = String(input.sourceEvent || "").trim()
  if (isMainnetDeployment() && isPiOnlyCommerceEnabled() && MAINNET_PI_ONLY_BLOCKED_GHC_EVENTS.has(sourceEvent)) {
    return { ok: false, error: "GHC_SPEND_DISABLED_ON_MAINNET" }
  }

  const env = readGhcServerEnv()
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    return { ok: false, error: "SERVER_UNAVAILABLE" }
  }

  try {
    const response = await fetch(`${env.supabaseUrl.replace(/\/$/, "")}/rest/v1/rpc/ghc_execute_spend`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        apikey: env.supabaseServiceRoleKey,
        Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        p_user_id: userId,
        p_amount: input.amount,
        p_reference_id: referenceId,
        p_reason: input.reason,
        p_source_event: input.sourceEvent,
      }),
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) return { ok: false, error: transportError }
    const result = parseGhcSpendRpcResult(data, input)
    if (!result.ok) return { ok: false, error: result.error }
    return { ok: true, idempotent: result.idempotent, tx: result.tx }
  } catch {
    return { ok: false, error: transportError }
  }
}
