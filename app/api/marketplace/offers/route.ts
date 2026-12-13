import { NextResponse } from "next/server"
import { securePrefixedId } from "@/lib/secure-id"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"
import {supabaseRpc, isRestSuccess} from "@/lib/server/supabase/rest-client"
import { notifyMarketplaceWorkflow } from "@/lib/server/social/marketplace-workflow-notifications"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" }

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers })
  const limited = await enforceUserMutationRateLimit(auth.userId, "marketplace/offers:POST", 8, 60_000, { failClosed: true })
  if (limited) return limited
  const parsed = await readBoundedJson(request, 4 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers })
  const listingId = typeof parsed.value.listingId === "string" ? parsed.value.listingId.trim() : ""
  const variantId = typeof parsed.value.variantId === "string" ? parsed.value.variantId.trim() : ""
  const priceText = typeof parsed.value.offerPrice === "string" ? parsed.value.offerPrice.trim() : String(parsed.value.offerPrice ?? "")
  const price = Number(priceText)
  const pricePrecision = priceText.includes(".") ? priceText.split(".")[1]?.length ?? 0 : 0
  const message = typeof parsed.value.message === "string" ? parsed.value.message.trim() : ""
  const key = String(request.headers.get("Idempotency-Key") || parsed.value.idempotencyKey || "").trim()
  if (!listingId || listingId.length > 160 || variantId.length > 120 || !Number.isFinite(price) || price <= 0 || price > 1_000_000 || /[eE]/.test(priceText) || pricePrecision > 8 || message.length > 500 || /[\u0000-\u001f\u007f]/.test(message) || !/^[A-Za-z0-9._:-]{8,128}$/.test(key)) return NextResponse.json({ ok: false, error: "INVALID_OFFER" }, { status: 400, headers })
  const r = await supabaseRpc<Record<string, unknown>>("gh_marketplace_offer_create", { p_id: securePrefixedId("moff"), p_listing_id: listingId, p_variant_id: variantId || null, p_buyer_id: auth.userId, p_price: price, p_message: message, p_key: key }, { timeoutMs: 10_000 })
  // Narrow the transport result before reading its success-only data field.
  if (!isRestSuccess(r)) return NextResponse.json({ ok: false, error: "OFFER_UNAVAILABLE" }, { status: 503, headers })
  const payload = r.data
  if (payload?.ok !== true) {
    const error = String(payload?.error || "OFFER_UNAVAILABLE")
    const status = error === "LISTING_NOT_FOUND" ? 404 : error === "CANNOT_OFFER_OWN" || error === "FORBIDDEN" ? 403 : error === "LISTING_UNAVAILABLE" || error === "VARIANT_UNAVAILABLE" || error === "VARIANT_SELECTION_REQUIRED" || error === "IDEMPOTENCY_CONFLICT" ? 409 : error === "INVALID_INPUT" || error === "INVALID_OFFER_PRICE" || error === "UNSUPPORTED_CURRENCY" ? 400 : 503
    return NextResponse.json({ ok: false, error }, { status, headers })
  }
  const offer = payload.offer && typeof payload.offer === "object" ? payload.offer as Record<string, unknown> : {}
  const notification = await notifyMarketplaceWorkflow({
    kind: "offer_received", recipientUserId: offer.seller_id, actorUserId: auth.userId,
    resourceId: offer.id,
  })
  return NextResponse.json({ ok: true, durable: true, duplicate: Boolean(payload.duplicate), offer: payload.offer, notification }, { status: payload.duplicate ? 200 : 201, headers })
}

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers })
  const limited = await enforceUserMutationRateLimit(auth.userId, "marketplace/offers:GET", 60, 60_000, { failClosed: true })
  if (limited) return limited
  const url = new URL(request.url)
  const role = url.searchParams.get("role") === "seller" ? "seller" : "buyer"
  const raw = Number(url.searchParams.get("limit") || 30)
  const limit = Number.isFinite(raw) ? Math.min(50, Math.max(1, Math.floor(raw))) : 30
  const r = await supabaseRpc<Record<string, unknown>>("gh_marketplace_offers_for_user", { p_user_id: auth.userId, p_role: role, p_limit: limit }, { timeoutMs: 8_000 })
  if (!isRestSuccess(r)) return NextResponse.json({ ok: false, error: "OFFERS_UNAVAILABLE" }, { status: 503, headers })
  const payload = r.data
  if (payload?.ok !== true) return NextResponse.json({ ok: false, error: "OFFERS_UNAVAILABLE" }, { status: 503, headers })
  return NextResponse.json({ ok: true, durable: true, role, offers: Array.isArray(payload.offers) ? payload.offers : [] }, { headers })
}
