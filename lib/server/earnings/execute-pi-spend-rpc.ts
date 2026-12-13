/** Durable PI earnings debit transport. Amounts are converted to atomic units. */
import { supabaseRpc } from "@/lib/server/supabase/rest-client"
import { piToAtomic } from "@/lib/wallet/pi-atomic"

export type PiSpendPurpose =
  | "marketplace_order" | "membership" | "listing_fee" | "digital_product"
  | "service" | "premium_upgrade" | "community_membership" | "messaging_premium"
  | "community_create_fee" | "listing_activation_fee" | "other"

export async function executePiEarningsSpendRpc(input: {
  userId: string
  amountPi: number
  referenceId: string
  reason: string
  purpose: PiSpendPurpose
}): Promise<{ ok: boolean; idempotent?: boolean; transaction?: unknown; error?: string }> {
  const userId = String(input.userId || "").trim()
  const referenceId = String(input.referenceId || "").trim()
  // PI ledger prices are exact to seven decimals. Never silently round a
  // checkout price upward or downward at the adapter boundary.
  const amountAtomic = Number.isFinite(input.amountPi) && input.amountPi > 0 &&
    Number(input.amountPi.toFixed(7)) === input.amountPi
    ? piToAtomic(input.amountPi)
    : 0
  if (!userId || userId.length > 160 || !referenceId || referenceId.length > 200 || !amountAtomic ||
      !["marketplace_order", "membership", "listing_fee", "digital_product", "service", "premium_upgrade", "community_membership", "messaging_premium", "community_create_fee", "listing_activation_fee", "other"].includes(input.purpose)) {
    return { ok: false, error: "INVALID_SPEND_BINDING" }
  }
  try {
    const response = await supabaseRpc("gh_earnings_spend", {
      p_user_id: userId,
      p_amount_atomic: amountAtomic,
      p_unique_ref: referenceId,
      p_reason: String(input.reason || "Purchase").slice(0, 180),
      p_purpose: input.purpose,
    }, { timeoutMs: 12_000 })
    if (!response.ok || !response.data || typeof response.data !== "object") {
      return { ok: false, error: "PI_EARNINGS_SPEND_UNAVAILABLE" }
    }
    const data = response.data as Record<string, unknown>
    if (data.ok !== true) return { ok: false, error: String(data.error || "PI_EARNINGS_SPEND_FAILED") }
    return {
      ok: true,
      idempotent: data.idempotent === true,
      transaction: data.entry ?? data.transaction ?? data,
    }
  } catch {
    // Ambiguous transport failures are intentionally not treated as a definite
    // debit failure; callers must retry with the same reference for safe recovery.
    return { ok: false, error: "PI_EARNINGS_SPEND_UNAVAILABLE" }
  }
}
