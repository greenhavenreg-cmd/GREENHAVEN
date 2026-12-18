/**
 * POST /api/messaging/premium
 * Purchase optional messaging utility with GHC (server ledger).
 * Never required for basic sendMessage.
 *
 * Body: { productId, referenceId?, metadata? }
 *
 * Spend path:
 * - Production / DB configured → durable ghc_execute_spend RPC
 * - Local/dev memory allowed → process store
 * Never invents success without a ledger write.
 */
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import {
  getMessagingPremiumProduct,
  MESSAGING_FREE_GUARANTEE,
} from "@/lib/domains/messaging-premium"
import {
  executeAuthoritativeSpend,
  getProcessGhcStore,
} from "@/lib/server/economy/store"
import { executePlatformInternalSpend } from "@/lib/server/payments/platform-checkout"
import { allowMemoryServer, isDatabaseConfigured } from "@/lib/server/economy/http"
import { checkMembershipEntitlementAccess, checkMembershipTierAccess } from "@/lib/server/membership/membership-access"

import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) {
    return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401 })
  }
  const __rateLimited = await enforceUserMutationRateLimit(auth.userId, "messaging/premium:POST", 60, 60_000, { failClosed: false })
  if (__rateLimited) return __rateLimited

  const parsedBody = await readBoundedJson(request, 64 * 1024)
  if (!parsedBody.ok) return NextResponse.json({ ok: false, error: parsedBody.error }, { status: parsedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400 })
  const body = parsedBody.value
  const productId = String(body.productId || "").trim()
  const product = getMessagingPremiumProduct(productId)
  if (!product) {
    return NextResponse.json({ ok: false, error: "UNKNOWN_PRODUCT" }, { status: 400 })
  }

  // Product catalog feature privileges are authorization rules, not UI hints.
  // Resolve them against the canonical server entitlement before any GHC debit.
  if (product.requiresEntitlement) {
    const access = await checkMembershipEntitlementAccess(auth.userId, product.requiresEntitlement)
    if (!access.ok) {
      return NextResponse.json(
        { ok: false, error: access.error, message: "Membership privilege could not be verified. No GHC was charged." },
        { status: access.status, headers: { "Cache-Control": "no-store" } },
      )
    }
    if (!access.allowed) {
      return NextResponse.json(
        { ok: false, error: "MEMBERSHIP_REQUIRED", requiredEntitlement: product.requiresEntitlement, currentTier: access.tier, message: "This feature requires the matching active membership privilege. No GHC was charged." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      )
    }
  }

  // Product catalog tier requirements are authorization rules, not UI hints.
  // Resolve them against the canonical server entitlement before any GHC debit.
  if (product.requiresTier?.length) {
    const access = await checkMembershipTierAccess(auth.userId, product.requiresTier)
    if (!access.ok) {
      return NextResponse.json(
        { ok: false, error: access.error, message: "Membership access could not be verified. No GHC was charged." },
        { status: access.status, headers: { "Cache-Control": "no-store" } },
      )
    }
    if (!access.allowed) {
      return NextResponse.json(
        { ok: false, error: "MEMBERSHIP_REQUIRED", requiredTiers: product.requiresTier, currentTier: access.tier, message: "An active VIP or VVIP entitlement is required. No GHC was charged." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      )
    }
  }

  if (product.priceGhc <= 0) {
    return NextResponse.json(
      {
        ok: false,
        error: "MEMBERSHIP_ONLY",
        message: "This feature is unlocked by membership, not a direct GHC charge",
        guarantee: MESSAGING_FREE_GUARANTEE,
      },
      { status: 400 }
    )
  }

  // The client sends one stable reference per purchase attempt so retries are idempotent in the
  // durable ledger. Bound its shape: it becomes a ledger key and must not carry arbitrary input.
  const suppliedReference = String(body.referenceId || "").trim()
  if (suppliedReference && !/^[A-Za-z0-9:_.-]{8,128}$/.test(suppliedReference)) {
    return NextResponse.json(
      { ok: false, error: "INVALID_REFERENCE", message: "Purchase reference is invalid. No GHC was charged." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    )
  }
  const referenceId =
    suppliedReference ||
    `msg_premium_${productId}_${auth.userId}_${Date.now()}`

  const spendInput = {
    userId: auth.userId,
    amount: product.priceGhc,
    referenceId,
    reason: product.title,
    sourceEvent: "MESSAGING_PREMIUM",
  }

  if (isDatabaseConfigured()) {
    const spend = await executePlatformInternalSpend({
      asset: "GHC",
      userId: auth.userId,
      amount: product.priceGhc,
      referenceId,
      purpose: "messaging_premium",
      description: product.title,
    })
    if (!spend.ok) {
      const status = spend.error === "GHC_SPEND_DISABLED_ON_MAINNET" ? 403 :
        spend.error === "SERVER_UNAVAILABLE" ? 503 :
        spend.error === "INSUFFICIENT_BALANCE" ? 400 : 400
      return NextResponse.json(
        {
          ok: false,
          error: spend.error || "SPEND_FAILED",
          guarantee: MESSAGING_FREE_GUARANTEE,
        },
        { status }
      )
    }
    return NextResponse.json({
      ok: true,
      productId: product.id,
      amountGhc: product.priceGhc,
      referenceId,
      transaction: spend.transaction || null,
      idempotent: spend.idempotent,
      durable: true,
      entitlement: {
        productId: product.id,
        userId: auth.userId,
        grantedAt: Date.now(),
        metadata: body.metadata || {},
      },
      guarantee: MESSAGING_FREE_GUARANTEE,
    })
  }

  if (!allowMemoryServer()) {
    return NextResponse.json(
      {
        ok: false,
        error: "SERVER_UNAVAILABLE",
        message: "Messaging premium spend requires durable ledger configuration.",
        guarantee: MESSAGING_FREE_GUARANTEE,
      },
      { status: 503 }
    )
  }

  const spend = await executeAuthoritativeSpend(getProcessGhcStore(), spendInput)
  if (!spend.ok) {
    const error = spend.error || "SPEND_FAILED"
    const status = error === "GHC_SPEND_DISABLED_ON_MAINNET" ? 403 : error === "INSUFFICIENT_BALANCE" ? 402 : 400
    return NextResponse.json(
      { ok: false, error, guarantee: MESSAGING_FREE_GUARANTEE },
      { status, headers: { "Cache-Control": "no-store" } }
    )
  }

  return NextResponse.json({
    ok: true,
    productId: product.id,
    amountGhc: product.priceGhc,
    referenceId,
    transaction: spend.tx,
    durable: false,
    entitlement: {
      productId: product.id,
      userId: auth.userId,
      grantedAt: Date.now(),
      metadata: body.metadata || {},
    },
    guarantee: MESSAGING_FREE_GUARANTEE,
  })
}

export async function GET() {
  const { listMessagingPremiumProducts, MESSAGING_FREE_GUARANTEE } = await import(
    "@/lib/domains/messaging-premium"
  )
  return NextResponse.json({
    ok: true,
    guarantee: MESSAGING_FREE_GUARANTEE,
    products: listMessagingPremiumProducts(),
  })
}
