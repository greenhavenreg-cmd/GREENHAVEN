/**
 * Platform-wide internal-balance payment orchestration.
 *
 * This module coordinates existing, asset-specific ledger authorities; it is
 * deliberately not a combined wallet or exchange layer. Product adapters
 * must resolve a server-owned amount/reference before calling it.
 */
import { executeGhcSpendRpc } from "@/lib/server/economy/execute-spend-rpc"
import { executePiEarningsSpendRpc } from "@/lib/server/earnings/execute-pi-spend-rpc"

export type InternalPaymentAsset = "GHC" | "PI"
export type CheckoutPurpose =
  | "marketplace_order"
  | "membership"
  | "listing_fee"
  | "digital_product"
  | "service"
  | "premium_upgrade"
  | "community_membership"
  | "messaging_premium"
  | "community_create_fee"
  | "listing_activation_fee"
  | "other"

export type PlatformInternalSpendInput = {
  asset: InternalPaymentAsset
  userId: string
  amount: number
  referenceId: string
  purpose: CheckoutPurpose
  description: string
}

export type PlatformInternalSpendResult = {
  ok: boolean
  idempotent?: boolean
  transaction?: unknown
  error?: string
}

const PURPOSE_EVENTS: Record<CheckoutPurpose, string> = {
  marketplace_order: "MARKETPLACE_PURCHASE",
  membership: "MEMBERSHIP_PURCHASE",
  listing_fee: "LISTING_FEE_PURCHASE",
  digital_product: "DIGITAL_PRODUCT_PURCHASE",
  service: "SERVICE_PURCHASE",
  premium_upgrade: "PREMIUM_UPGRADE_PURCHASE",
  community_membership: "COMMUNITY_MEMBERSHIP_PURCHASE",
  messaging_premium: "MESSAGING_PREMIUM",
  community_create_fee: "COMMUNITY_CREATE_FEE",
  listing_activation_fee: "MARKETPLACE_LISTING_FEE",
  other: "PLATFORM_PURCHASE",
}

/**
 * Execute exactly one asset-specific debit. PI is converted to 1e-7 atomic
 * units by its own adapter; GHC retains the existing numeric(18,4) RPC.
 * There is intentionally no cross-asset conversion or fallback rail.
 */
export async function executePlatformInternalSpend(
  input: PlatformInternalSpendInput,
): Promise<PlatformInternalSpendResult> {
  const userId = String(input.userId || "").trim()
  const referenceId = String(input.referenceId || "").trim()
  const description = String(input.description || "Purchase").trim().slice(0, 180)
  if (!userId || userId.length > 160 || !referenceId || referenceId.length > 200 ||
      !Number.isFinite(input.amount) || input.amount <= 0 || !description ||
      !Object.prototype.hasOwnProperty.call(PURPOSE_EVENTS, input.purpose) ||
      (input.asset !== "GHC" && input.asset !== "PI")) {
    return { ok: false, error: "INVALID_SPEND_BINDING" }
  }

  if (input.asset === "GHC") {
    const result = await executeGhcSpendRpc({
      userId,
      amount: input.amount,
      referenceId,
      reason: description,
      sourceEvent: PURPOSE_EVENTS[input.purpose],
    })
    return { ok: result.ok, idempotent: result.idempotent, transaction: result.tx, error: result.error }
  }

  if (input.asset === "PI") {
    const result = await executePiEarningsSpendRpc({
      userId,
      amountPi: input.amount,
      referenceId,
      reason: description,
      purpose: input.purpose,
    })
    return { ok: result.ok, idempotent: result.idempotent, transaction: result.transaction, error: result.error }
  }

  return { ok: false, error: "UNSUPPORTED_INTERNAL_ASSET" }
}

/** Checkout rails are a policy decision per purchase adapter, never inferred from a balance. */
export function eligibleCheckoutRails(input: {
  acceptedAssets: readonly InternalPaymentAsset[]
  piNetworkEnabled: boolean
}): Array<"ghc_balance" | "pi_balance" | "pi_network"> {
  const rails: Array<"ghc_balance" | "pi_balance" | "pi_network"> = []
  if (input.acceptedAssets.includes("GHC")) rails.push("ghc_balance")
  if (input.acceptedAssets.includes("PI")) rails.push("pi_balance")
  if (input.piNetworkEnabled) rails.push("pi_network")
  return rails
}

/**
 * Run a domain-owned atomic purchase (for example GHC debit + membership
 * entitlement) under the same checkout contract without splitting its DB
 * transaction or moving its ledger authority into this module.
 */
export async function executePlatformAtomicPurchase<T>(input: {
  purpose: CheckoutPurpose
  userId: string
  referenceId: string
  execute: () => Promise<T>
}): Promise<{ ok: true; result: T } | { ok: false; error: string }> {
  const userId = String(input.userId || "").trim()
  const referenceId = String(input.referenceId || "").trim()
  if (!userId || userId.length > 160 || !referenceId || referenceId.length > 200 ||
      !Object.prototype.hasOwnProperty.call(PURPOSE_EVENTS, input.purpose) ||
      typeof input.execute !== "function") {
    return { ok: false, error: "INVALID_ATOMIC_PURCHASE_BINDING" }
  }
  try {
    return { ok: true, result: await input.execute() }
  } catch {
    // The domain adapter must retry with this same reference and inspect its
    // durable state; never assume a thrown transport means rollback.
    return { ok: false, error: "ATOMIC_PURCHASE_OUTCOME_UNKNOWN" }
  }
}
