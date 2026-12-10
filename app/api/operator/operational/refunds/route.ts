/**
 * Operator: refund request intake only.
 * Provider outcomes must be recorded by a separately verified provider adapter.
 * Requires x-ghc-operator-key; the shared key alone is not provider evidence.
 */
import { NextResponse } from "next/server"
import { assertOperatorKey } from "@/lib/server/marketplace/operational-rpc"
import { OPERATOR_KEY_AUDIT_ACTOR } from "@/lib/server/security/operator-audit-actor"
import {
  beginRefundRequest,
} from "@/lib/server/marketplace/operational-refunds"

import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceOperatorMutationRateLimit } from "@/lib/server/security/operator-rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "private, no-store, max-age=0" }

function reply(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status, headers: noStore })
}

export async function POST(request: Request) {
  if (!assertOperatorKey(request.headers.get("x-ghc-operator-key"))) {
    return reply({ ok: false, error: "OPERATOR_UNAUTHORIZED" }, 401)
  }
  const limited = await enforceOperatorMutationRateLimit("operational-refunds", 20, 60_000)
  if (limited) return limited
  const parsedBody = await readBoundedJson(request, 32 * 1024)
  if (!parsedBody.ok) return reply({ ok: false, error: parsedBody.error }, parsedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400)
  const body = parsedBody.value

  const action = String(body.action || "")
  const orderId = String(body.orderId || "").trim()
  const provider = String(body.provider || "").trim() as "pi" | "ghc"
  const providerPaymentRef = String(body.providerPaymentRef || "").trim()
  const grossAmount = Number(body.grossAmount)
  const sellerNetReduction = Number(body.sellerNetReduction)
  const idempotencyKey = String(body.idempotencyKey || "").trim()

  if (!orderId || !["pi", "ghc"].includes(provider) || !idempotencyKey) {
    return reply({ ok: false, error: "INVALID_INPUT" }, 400)
  }

  if (action === "request") {
    const result = await beginRefundRequest({
      orderId,
      provider,
      providerPaymentRef,
      grossAmount,
      sellerNetReduction,
      idempotencyKey,
      // A shared key cannot identify a human operator. Ignore caller-supplied actor labels.
      actorId: OPERATOR_KEY_AUDIT_ACTOR,
      metadata: typeof body.metadata === "object" && body.metadata ? (body.metadata as Record<string, unknown>) : {},
    })
    return reply({ ...result, ok: result.ok !== false }, result.ok === false ? 409 : 200)
  }

  if (action === "confirm" || action === "fail") {
    // An operator key and caller-supplied JSON are not provider evidence.
    // Recording either outcome can mutate the order and append a refund ledger
    // adjustment, so this route must never promote an unverified assertion.
    // A provider-specific adapter/webhook may call the recording RPC only after
    // independently verifying the provider's authoritative response/signature.
    return reply({
      ok: false,
      error: "PROVIDER_VERIFICATION_REQUIRED",
      message: "Refund outcomes can only be recorded by a provider-verified adapter. This operator endpoint accepts refund requests only.",
    }, 409)
  }

  return reply({ ok: false, error: "UNKNOWN_ACTION", allowed: ["request", "confirm", "fail"] }, 400)
}
