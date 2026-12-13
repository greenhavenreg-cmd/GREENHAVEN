import { NextResponse } from "next/server"
import { securePrefixedId } from "@/lib/secure-id"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"
import { supabaseRpc } from "@/lib/server/supabase/rest-client"
import {
  normalizeWorkflowAsset,
  normalizeWorkflowCorrelationId,
  normalizeWorkflowReference,
} from "@/lib/active-upgrades/workflow-integrity"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type CheckoutGroupRpcPayload = Record<string, unknown> & {
  ok?: boolean
  error?: string
  group?: unknown
  groups?: unknown
}

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401 })

  const limited = await enforceUserMutationRateLimit(
    auth.userId,
    "marketplace/checkout-groups:POST",
    6,
    60_000,
    { failClosed: true },
  )
  if (limited) return limited

  const parsed = await readBoundedJson(request, 5 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 })

  const body = parsed.value
  const orderIds = Array.isArray(body.orderIds)
    ? body.orderIds.filter((value): value is string => typeof value === "string")
    : []
  const currency = normalizeWorkflowAsset(body.currency)
  const idempotencyKey = normalizeWorkflowCorrelationId(
    request.headers.get("Idempotency-Key") || body.idempotencyKey,
  )

  if (
    orderIds.length < 1 ||
    orderIds.length > 20 ||
    new Set(orderIds).size !== orderIds.length ||
    orderIds.some((id) => !normalizeWorkflowReference(id)) ||
    !currency ||
    !idempotencyKey
  ) {
    return NextResponse.json({ ok: false, error: "INVALID_CHECKOUT_GROUP" }, { status: 400 })
  }

  const result = await supabaseRpc<CheckoutGroupRpcPayload>(
    "gh_marketplace_checkout_group_upsert",
    {
      p_id: securePrefixedId("mcg"),
      p_buyer_id: auth.userId,
      p_key: idempotencyKey,
      p_currency: currency,
      p_order_ids: orderIds,
    },
    { timeoutMs: 10_000 },
  )

  // Narrow the discriminated RestResult union before reading its success payload.
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: "CHECKOUT_GROUP_FAILED" }, { status: 409 })
  }

  const payload = result.data
  if (payload.ok !== true) {
    return NextResponse.json(
      { ok: false, error: String(payload.error || "CHECKOUT_GROUP_FAILED") },
      { status: 409 },
    )
  }

  return NextResponse.json(
    { ok: true, durable: true, group: payload.group, aggregatePayment: false },
    { headers: { "Cache-Control": "private,no-store" } },
  )
}

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401 })

  const limited = await enforceUserMutationRateLimit(
    auth.userId,
    "marketplace/checkout-groups:GET",
    40,
    60_000,
    { failClosed: true },
  )
  if (limited) return limited

  const rawLimit = Number(new URL(request.url).searchParams.get("limit") || 20)
  const limit = Number.isFinite(rawLimit) ? Math.min(30, Math.max(1, Math.floor(rawLimit))) : 20
  const result = await supabaseRpc<CheckoutGroupRpcPayload>(
    "gh_marketplace_checkout_groups_for_user",
    { p_buyer_id: auth.userId, p_limit: limit },
    { timeoutMs: 8_000 },
  )

  // Do not access data until the REST result has been narrowed to its success branch.
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: "CHECKOUT_GROUPS_UNAVAILABLE" },
      { status: 503, headers: { "Cache-Control": "private,no-store" } },
    )
  }

  const payload = result.data
  if (payload.ok !== true) {
    return NextResponse.json(
      { ok: false, error: "CHECKOUT_GROUPS_UNAVAILABLE" },
      { status: 503, headers: { "Cache-Control": "private,no-store" } },
    )
  }

  return NextResponse.json(
    { ok: true, durable: true, groups: Array.isArray(payload.groups) ? payload.groups : [] },
    { headers: { "Cache-Control": "private,no-store", Vary: "Authorization, Cookie" } },
  )
}
