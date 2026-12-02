/** Asset-specific, idempotent reversal transport for platform checkout. */
import { supabaseRpc } from "@/lib/server/supabase/rest-client"
import { piToAtomic } from "@/lib/wallet/pi-atomic"
import type { InternalPaymentAsset } from "@/lib/server/payments/platform-checkout"

export type PlatformRefundInput = {
  asset: InternalPaymentAsset
  userId: string
  originalReference: string
  refundReference: string
  amount: number
  reason: string
}
export type PlatformRefundResult = { ok: boolean; idempotent?: boolean; reversalId?: string; error?: string }

/**
 * Refund only after the domain adapter has durably voided/revoked fulfillment.
 * The RPC binds the reversal to the original debit and enforces cumulative caps.
 */
export async function executePlatformInternalRefund(input: PlatformRefundInput): Promise<PlatformRefundResult> {
  const userId = String(input.userId || "").trim()
  const originalReference = String(input.originalReference || "").trim()
  const refundReference = String(input.refundReference || "").trim()
  const reason = String(input.reason || "Platform purchase refund").trim().slice(0, 180)
  if (!userId || userId.length > 160 || !originalReference || originalReference.length > 200 ||
      !refundReference || refundReference.length > 200 || refundReference === originalReference ||
      !Number.isFinite(input.amount) || input.amount <= 0 || !reason ||
      (input.asset !== "GHC" && input.asset !== "PI")) return { ok: false, error: "INVALID_REFUND_BINDING" }

  let rpc: string
  let body: Record<string, unknown>
  if (input.asset === "GHC") {
    if (Number(input.amount.toFixed(4)) !== input.amount) return { ok: false, error: "INVALID_GHC_REFUND_PRECISION" }
    rpc = "ghc_platform_purchase_refund"
    body = { p_user_id: userId, p_original_reference: originalReference, p_refund_reference: refundReference, p_amount: input.amount, p_reason: reason }
  } else {
    if (Number(input.amount.toFixed(7)) !== input.amount) return { ok: false, error: "INVALID_PI_REFUND_PRECISION" }
    const amountAtomic = piToAtomic(input.amount)
    if (!amountAtomic) return { ok: false, error: "INVALID_PI_REFUND_AMOUNT" }
    rpc = "gh_earnings_platform_purchase_refund"
    body = { p_user_id: userId, p_original_reference: originalReference, p_refund_reference: refundReference, p_amount_atomic: amountAtomic, p_reason: reason }
  }
  const response = await supabaseRpc<Record<string, unknown>>(rpc, body, { timeoutMs: 12_000 })
  if (!response.ok || !response.data || typeof response.data !== "object") return { ok: false, error: "REFUND_RPC_UNAVAILABLE" }
  const data = response.data
  if (data.ok !== true) return { ok: false, error: String(data.error || "REFUND_FAILED") }
  const reversalId = String(data.transactionId || data.entryId || "")
  return { ok: true, idempotent: data.idempotent === true, reversalId: reversalId || undefined }
}
