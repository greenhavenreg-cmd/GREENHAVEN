import { isGhcMembershipUpgradeEnabled, isPiOnlyCommerceEnabled } from "@/lib/server/economy/pi-only-commerce"
/**
 * POST /api/membership/activate
 * Server grants VIP/VVIP only after verified Pi intent COMPLETED or GHC catalog spend.
 */
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import {
  getEntitlement,
  tryGetEntitlementAuthoritative,
  grantEntitlement,
  tryGrantMembershipFromCompletedIntent,
} from "@/lib/server/membership/entitlement-store"
import {
  loadPaymentIntent,
  loadByProviderPaymentId,
} from "@/lib/server/payments/intent-store"
import {
  executeAuthoritativeSpend,
  getProcessGhcStore,
} from "@/lib/server/economy/store"
import { allowMemoryServer, isDatabaseConfigured } from "@/lib/server/economy/http"
import { readGhcServerEnv as readEnv } from "@/lib/server/economy/env"
import { getRequestContext } from "@/lib/server/foundation/request-context"
import { z } from "zod"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { addCalendarMonths, getMembershipGhcPrice, getMembershipPiPrice, membershipPeriodForPaidMonths, paidMonthsForMembershipPeriod, type PaidMembershipMonths } from "@/lib/membership-pricing"
import { queueReferralReward } from "@/lib/server/referral/referral-service"
import { isVerifiedPiMembershipIntent } from "@/lib/server/membership/renewal-policy"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { executePlatformAtomicPurchase } from "@/lib/server/payments/platform-checkout"
import { recordGhcNotification } from "@/lib/server/economy/notifications"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/** Informational membership event; the entitlement/payment authority is already committed. */
async function notifyMembershipActivated(input: { userId: string; tier: "vip" | "vvip"; referenceId: string; source: "pi" | "ghc" }) {
  const referenceId = String(input.referenceId || "").trim()
  if (!referenceId || referenceId.length > 180 || /[\u0000-\u001f\u007f]/.test(referenceId)) return { ok: false }
  return recordGhcNotification({
    userId: input.userId,
    eventType: "MEMBERSHIP_ACTIVATED",
    title: `${input.tier.toUpperCase()} membership activated`,
    body: `Your ${input.tier.toUpperCase()} membership is active.`,
    referenceId,
    dedupeKey: `membership-activated:${input.source}:${referenceId}:${input.userId}`,
    metadata: { tier: input.tier, source: input.source, kind: "membership_activation", referenceId },
  }).catch(() => ({ ok: false }))
}

async function rpcPurchaseMembership(input: {
  userId: string
  amount: number
  referenceId: string
  reason: string
  row: Record<string, unknown>
}): Promise<{ ok: boolean; error?: string; spend?: unknown; idempotent?: boolean }> {
  const env = readEnv()
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    return { ok: false, error: "SERVER_UNAVAILABLE" }
  }
  if (!input.userId?.trim() || input.userId.length > 160 || !input.referenceId?.trim()
    || input.referenceId.length > 160 || /[\u0000-\u001f\u007f]/.test(input.userId + input.referenceId)
    || !Number.isFinite(input.amount) || input.amount <= 0
    || String(input.row?.user_id || "") !== input.userId
    || String(input.row?.purchase_ref || "") !== input.referenceId
    || !["vip", "vvip"].includes(String(input.row?.tier || ""))) {
    return { ok: false, error: "INVALID_INPUT" }
  }
  try {
    const res = await fetch(
      `${env.supabaseUrl.replace(/\/$/, "")}/rest/v1/rpc/ghc_purchase_membership`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: env.supabaseServiceRoleKey,
          Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        },
        body: JSON.stringify({
          p_user_id: input.userId,
          p_amount: input.amount,
          p_reference_id: input.referenceId,
          p_reason: input.reason,
          p_row: input.row,
        }),
        signal: AbortSignal.timeout(10_000),
      }
    )
    const data = await res.json().catch(() => null) as unknown
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { ok: false, error: "SERVER_UNAVAILABLE" }
    }
    const payload = data as Record<string, unknown>
    if (!res.ok || payload.ok === false) {
      const error = typeof payload.error === "string" && /^[A-Z0-9_]{2,80}$/.test(payload.error)
        ? payload.error
        : "MEMBERSHIP_PURCHASE_FAILED"
      return { ok: false, error }
    }
    const spend = payload.spend && typeof payload.spend === "object" && !Array.isArray(payload.spend)
      ? payload.spend as Record<string, unknown>
      : null
    const entitlement = payload.entitlement && typeof payload.entitlement === "object" && !Array.isArray(payload.entitlement)
      ? payload.entitlement as Record<string, unknown>
      : null
    const idempotent = payload.idempotent
    const spendIdempotent = spend?.idempotent
    const linkedEntitlement = !!entitlement
      && String(entitlement.user_id || "") === input.userId
      && String(entitlement.purchase_ref || "") === input.referenceId
      && String(entitlement.tier || "") === String(input.row.tier)
      && entitlement.active === true
    const linkedSpend = !!spend && spend.ok === true
      && typeof spendIdempotent === "boolean"
      && String(spend.referenceId || "") === input.referenceId
      && (idempotent === true
        ? spendIdempotent === true
        : spendIdempotent === false
          && typeof spend.transactionId === "string" && !!spend.transactionId.trim()
          && spend.transactionId.length <= 160
          && Number.isFinite(Number(spend.amount)) && Number(spend.amount) > 0
          && Math.abs(Number(spend.amount) - input.amount) <= 0.0001)
    if (payload.ok !== true || typeof idempotent !== "boolean" || !linkedEntitlement || !linkedSpend) {
      // The atomic RPC may have committed even if its response is incomplete.
      // Treat it as ambiguous; retrying the same reference uses DB idempotency.
      return { ok: false, error: "SERVER_UNAVAILABLE" }
    }
    return { ok: true, idempotent, spend: payload.spend }
  } catch {
    return { ok: false, error: "MEMBERSHIP_PURCHASE_RPC_FAILED" }
  }
}

export async function POST(request: Request) {
  const reqCtx = getRequestContext(request.headers)
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) {
    return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: { "x-request-id": reqCtx.requestId } })
  }

  const rateLimit = await checkDurableRateLimit(`membership-activate:${auth.userId}`, 8, 60_000, { onUnavailable: "deny" })
  if (!rateLimit.ok) {
    return NextResponse.json({ ok: false, error: durableRateLimitCode(rateLimit), message: "Membership purchase protection is temporarily limiting requests." }, {
      status: durableRateLimitStatus(rateLimit),
      headers: { "x-request-id": reqCtx.requestId, "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache" },
    })
  }

  const boundedBody = await readBoundedJson(request, 8 * 1024)
  if (!boundedBody.ok) {
    return NextResponse.json({ ok: false, error: boundedBody.error }, { status: boundedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers: { "x-request-id": reqCtx.requestId, "Cache-Control": "no-store" } })
  }
  const raw = boundedBody.value
  const schema = z.object({
    tier: z.enum(["vip", "vvip"]),
    period: z.enum(["monthly", "four_months", "eight_months", "yearly"]).optional(),
    billingPeriod: z.enum(["monthly", "four_months", "eight_months", "yearly"]).optional(),
    paidMonths: z.union([z.literal(1), z.literal(4), z.literal(8), z.literal(12)]).optional(),
    method: z.enum(["pi", "ghc"]),
    intentId: z.string().max(120).optional(),
    paymentId: z.string().max(120).optional(),
    spendReferenceId: z.string().max(160).optional(),
  })
  const parsed = schema.safeParse({
    ...raw,
    tier: String((raw as { tier?: string }).tier || "").toLowerCase(),
    period: String((raw as { period?: string }).period || "").toLowerCase() || undefined,
    billingPeriod: String((raw as { billingPeriod?: string }).billingPeriod || "").toLowerCase() || undefined,
    method: String((raw as { method?: string }).method || "").toLowerCase(),
  })
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "INVALID_BODY", details: parsed.error.flatten() },
      { status: 400, headers: { "x-request-id": reqCtx.requestId } }
    )
  }
  const tier = parsed.data.tier
  if (parsed.data.period && parsed.data.billingPeriod && parsed.data.period !== parsed.data.billingPeriod) {
    return NextResponse.json(
      { ok: false, error: "CONFLICTING_MEMBERSHIP_PERIODS" },
      { status: 400, headers: { "x-request-id": reqCtx.requestId, "Cache-Control": "no-store" } },
    )
  }
  const requestedPeriod = parsed.data.period || parsed.data.billingPeriod
  const periodMonths = requestedPeriod ? paidMonthsForMembershipPeriod(requestedPeriod) : null
  if (parsed.data.paidMonths && periodMonths && parsed.data.paidMonths !== periodMonths) {
    return NextResponse.json(
      { ok: false, error: "CONFLICTING_MEMBERSHIP_DURATION" },
      { status: 400, headers: { "x-request-id": reqCtx.requestId, "Cache-Control": "no-store" } },
    )
  }
  const requestedMonths = parsed.data.paidMonths || periodMonths || 1
  if (!requestedMonths) {
    return NextResponse.json({ ok: false, error: "UNSUPPORTED_MEMBERSHIP_DURATION" }, { status: 400 })
  }
  const paidMonths = requestedMonths as PaidMembershipMonths
  const period = membershipPeriodForPaidMonths(paidMonths)
  const method = parsed.data.method
  const body = { ...raw, ...parsed.data, period, paidMonths, tier, method }
  const ghcMembershipUpgradeEnabled = isGhcMembershipUpgradeEnabled()
  if (isPiOnlyCommerceEnabled() && method !== "pi" && !(method === "ghc" && ghcMembershipUpgradeEnabled)) {
    return NextResponse.json({ ok: false, error: "PI_ONLY_MEMBERSHIP_PAYMENT_REQUIRED" }, { status: 403, headers: { "Cache-Control": "no-store" } })
  }

  // Idempotent / already-active: same tier still valid — do not charge again.
  // In database mode an unreadable entitlement store must fail closed before any debit.
  try {
    const existingResult = await tryGetEntitlementAuthoritative(auth.userId)
    if (!existingResult.ok && isDatabaseConfigured()) {
      return NextResponse.json(
        { ok: false, error: "MEMBERSHIP_STORE_UNAVAILABLE", message: "Membership status could not be verified. No payment was taken." },
        { status: 503 }
      )
    }
    const existingIsActive = existingResult.ok &&
      existingResult.entitlement.tier !== "free" &&
      existingResult.entitlement.active !== false &&
      (!existingResult.entitlement.expiresAt || existingResult.entitlement.expiresAt > Date.now() + 60_000)
    if (existingIsActive && existingResult.entitlement.tier === "vvip" && tier === "vip") {
      return NextResponse.json(
        { ok: false, error: "MEMBERSHIP_DOWNGRADE_NOT_ALLOWED", message: "Your VVIP membership is already the highest tier. A lower-tier purchase is not available while it is active." },
        { status: 409, headers: { "Cache-Control": "no-store" } },
      )
    }
    if (
      existingResult.ok &&
      existingResult.entitlement.tier === tier &&
      existingResult.entitlement.active !== false &&
      (!existingResult.entitlement.expiresAt ||
        existingResult.entitlement.expiresAt > Date.now() + 60_000)
    ) {
      // An idempotent membership retry also repairs a notification that may
      // have failed after the original entitlement commit. Only first-party
      // GHC/PI purchase references are eligible; external/admin grants are not.
      const existingSource = existingResult.entitlement.source
      const notification = (existingSource === "pi" || existingSource === "ghc") && existingResult.entitlement.purchaseRef
        ? await notifyMembershipActivated({
            userId: auth.userId,
            tier: existingResult.entitlement.tier as "vip" | "vvip",
            referenceId: existingResult.entitlement.purchaseRef,
            source: existingSource,
          })
        : { ok: false }
      return NextResponse.json(
        {
          ok: true,
          entitlement: existingResult.entitlement,
          alreadyActive: true,
          notification: notification.ok ? "delivered" : "unavailable",
          message: "Membership already active for this tier",
        },
        { status: 200 }
      )
    }
  } catch {
    if (isDatabaseConfigured()) {
      return NextResponse.json(
        { ok: false, error: "MEMBERSHIP_STORE_UNAVAILABLE", message: "Membership status could not be verified. No payment was taken." },
        { status: 503 }
      )
    }
  }

  if (method === "pi") {
    const intentId = String(body.intentId || "").trim()
    const paymentId = String(body.paymentId || "").trim()

    let intent =
      (intentId ? await loadPaymentIntent(intentId) : null) ||
      (paymentId ? await loadByProviderPaymentId(paymentId) : null)

    if (!intent) {
      return NextResponse.json(
        {
          ok: false,
          error: "INTENT_REQUIRED",
          message: "Durable COMPLETED payment intent required — client paymentId/txid is not enough",
        },
        { status: 409 }
      )
    }

    if (intent.userId !== auth.userId) {
      return NextResponse.json({ ok: false, error: "FORBIDDEN" }, { status: 403 })
    }

    if (intent.status !== "COMPLETED" && intent.status !== "FULFILLED") {
      return NextResponse.json(
        { ok: false, error: "PAYMENT_NOT_COMPLETED", status: intent.status },
        { status: 409 }
      )
    }

    if (!isVerifiedPiMembershipIntent(intent)) {
      return NextResponse.json({ ok: false, error: "VERIFIED_PI_MEMBERSHIP_INTENT_REQUIRED" }, { status: 409 })
    }

    const expectedPi = getMembershipPiPrice(tier, paidMonths).chargePi
    if (Math.abs(Number(intent.amount) - expectedPi) > 0.001) {
      return NextResponse.json(
        { ok: false, error: "amount_mismatch", expected: expectedPi, actual: intent.amount },
        { status: 409 }
      )
    }

    // Durable intent must name the exact catalog product (tier+period). Do not
    // accept a bare purpose "membership" alone — that would let a VIP payment
    // activate VVIP (or vice versa) when amounts are not checked strictly enough.
    const productId = String(intent.metadata?.productId || "")
    const expected = `membership_${tier}_${period}`
    if (!productId || productId !== expected) {
      return NextResponse.json(
        { ok: false, error: "PRODUCT_MISMATCH", expected, productId: productId || null },
        { status: 409 }
      )
    }

    const grant = await tryGrantMembershipFromCompletedIntent({
      userId: auth.userId,
      intent: {
        id: intent.id,
        userId: intent.userId,
        provider: intent.provider,
        purpose: intent.purpose,
        status: intent.status,
        amount: intent.amount,
        currency: intent.currency,
        providerPaymentId: intent.providerPaymentId,
        metadata: intent.metadata,
      },
    })
    if (!grant.granted || !grant.entitlement) {
      const code = String(grant.error || "MEMBERSHIP_DURABLE_WRITE_FAILED")
      console.error("[membership/activate] verified Pi grant pending", code)
      return NextResponse.json(
        {
          ok: false,
          error: code,
          paymentCompleted: true,
          retryable: true,
          message: "Payment is complete but membership activation is not yet confirmed. Refresh or recover the purchase; do not pay again.",
          paymentIntentId: intent.id,
        },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      )
    }
    const notification = await notifyMembershipActivated({ userId: auth.userId, tier, referenceId: intent.id, source: "pi" })
    return NextResponse.json(
      { ok: true, entitlement: grant.entitlement, notification: notification.ok ? "delivered" : "unavailable" },
      { headers: { "Cache-Control": "no-store" } },
    )
  }

  // method === "ghc"
  const price = getMembershipGhcPrice(tier, paidMonths).chargeGhc
  const referenceId =
    String(body.spendReferenceId || "").trim() ||
    `membership_${tier}_${period}_${auth.userId}`

  if (isDatabaseConfigured()) {
    const now = Date.now()
    const accessMonths = paidMonths + 1
    const expiresAt = addCalendarMonths(now, accessMonths)
    const atomicPurchase = await executePlatformAtomicPurchase({
      purpose: "membership",
      userId: auth.userId,
      referenceId,
      execute: () => rpcPurchaseMembership({
        userId: auth.userId,
        amount: price,
        referenceId,
        reason: `Membership ${tier} ${paidMonths}-month plan with one bonus month`,
        row: {
          user_id: auth.userId,
          tier,
          active: true,
          started_at: new Date(now).toISOString(),
          expires_at: new Date(expiresAt).toISOString(),
          billing_period: period,
          source: "ghc",
          purchase_ref: referenceId,
          payment_intent_id: null,
        },
      }),
    })
    const purchase = atomicPurchase.ok ? atomicPurchase.result : { ok: false as const, error: atomicPurchase.error }
    if (!purchase.ok) {
      const status = purchase.error === "INSUFFICIENT_BALANCE" ? 402 : 503
      return NextResponse.json(
        {
          ok: false,
          error: purchase.error || "MEMBERSHIP_PURCHASE_FAILED",
          message:
            purchase.error === "INSUFFICIENT_BALANCE"
              ? "Insufficient GHC balance for this membership plan"
              : "Could not atomically complete GHC spend and membership entitlement",
        },
        { status }
      )
    }
    const loaded = await tryGetEntitlementAuthoritative(auth.userId)
    if (!loaded.ok) {
      return NextResponse.json(
        { ok: false, error: "MEMBERSHIP_DURABLE_WRITE_FAILED", message: "Purchase was committed but the entitlement read is temporarily unavailable. Refresh membership status; do not purchase again." },
        { status: 503 }
      )
    }
    void queueReferralReward({
      referredUserId: auth.userId,
      membershipReferenceId: referenceId,
      chargedGhc: price,
    }).catch(() => undefined)
    const notification = await notifyMembershipActivated({ userId: auth.userId, tier, referenceId, source: "ghc" })
    return NextResponse.json({ ok: true, entitlement: loaded.entitlement, spend: purchase.spend, idempotent: purchase.idempotent, notification: notification.ok ? "delivered" : "unavailable" })
  }

  if (allowMemoryServer()) {
    const spend = await executeAuthoritativeSpend(getProcessGhcStore(), {
      userId: auth.userId,
      amount: price,
      referenceId,
      reason: `Membership ${tier} ${paidMonths}-month plan with one bonus month`,
      sourceEvent: "PREMIUM_PURCHASE",
    })
    if (!spend.ok) {
      return NextResponse.json(
        { ok: false, error: spend.error || "SPEND_FAILED" },
        { status: 400 }
      )
    }
    const entitlement = await grantEntitlement({
      userId: auth.userId,
      tier,
      billingPeriod: period,
      source: "ghc",
      purchaseRef: spend.tx?.id || referenceId,
    })
    void queueReferralReward({
      referredUserId: auth.userId,
      membershipReferenceId: String(spend.tx?.id || referenceId),
      chargedGhc: price,
    }).catch(() => undefined)
    const notification = await notifyMembershipActivated({ userId: auth.userId, tier, referenceId: String(spend.tx?.id || referenceId), source: "ghc" })
    return NextResponse.json({ ok: true, entitlement, spend: spend.tx, notification: notification.ok ? "delivered" : "unavailable" })
  }

  return NextResponse.json(
    {
      ok: false,
      error: "SERVER_UNAVAILABLE",
      message: "GHC membership spend requires database or GHC_SERVER_MEMORY=1",
    },
    { status: 503 }
  )
}

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) {
    return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401 })
  }
  const result = await tryGetEntitlementAuthoritative(auth.userId)
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: "MEMBERSHIP_STORE_UNAVAILABLE" },
      { status: 503 }
    )
  }
  return NextResponse.json({
    ok: true,
    entitlement: result.entitlement,
    source: result.source,
  })
}
