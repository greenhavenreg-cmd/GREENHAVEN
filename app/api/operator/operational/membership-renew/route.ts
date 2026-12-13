import { NextResponse } from "next/server"
import { assertOperatorKey } from "@/lib/server/marketplace/operational-rpc"
import { renewMembershipFromVerifiedIntent } from "@/lib/server/membership/renewal-workflow"
import { recordGhcNotification } from "@/lib/server/economy/notifications"

import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceOperatorMutationRateLimit } from "@/lib/server/security/operator-rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "private, no-store, max-age=0" }

function reply(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: noStore })
}

/**
 * Operator or trusted payment-completion path: renew from verified payment intent.
 * Payment must already be completed and catalog-bound in the database RPC.
 */
export async function POST(request: Request) {
  if (!assertOperatorKey(request.headers.get("x-ghc-operator-key"))) {
    return reply({ ok: false, error: "OPERATOR_UNAUTHORIZED" }, 401)
  }
  const limited = await enforceOperatorMutationRateLimit("membership-renewal", 20, 60_000)
  if (limited) return limited
  const parsedBody = await readBoundedJson(request, 32 * 1024)
  if (!parsedBody.ok) return reply({ ok: false, error: parsedBody.error }, parsedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400)
  const body = parsedBody.value

  const paymentIntentId = String(body.paymentIntentId || "").trim()
  const userId = String(body.userId || "").trim()
  if (!paymentIntentId || !userId) {
    return reply({ ok: false, error: "PAYMENT_INTENT_AND_USER_REQUIRED" }, 400)
  }

  const result = await renewMembershipFromVerifiedIntent({ paymentIntentId, userId })
  if (result.ok !== true) return reply({ ...result, ok: false }, 409)
  // renewal-workflow validates the completed provider intent and commits the
  // entitlement before this informational, idempotent notification is emitted.
  const notification = await recordGhcNotification({
    userId,
    eventType: "MEMBERSHIP_RENEWED",
    title: "Membership renewed",
    body: "Your GreenHaven membership renewal has been confirmed.",
    referenceId: paymentIntentId,
    dedupeKey: `membership-renewed:${paymentIntentId}:${userId}`,
    metadata: { kind: "membership_renewal", paymentIntentId },
  }).catch(() => ({ ok: false }))
  return reply({ ...result, ok: true, notification: notification.ok ? "delivered" : "unavailable" }, 200)
}
