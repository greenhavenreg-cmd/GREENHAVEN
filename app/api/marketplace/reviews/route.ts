import { NextResponse } from "next/server"
import { securePrefixedId } from "@/lib/secure-id"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"
import {supabaseRpc, isRestSuccess} from "@/lib/server/supabase/rest-client"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" }

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers })
  const sellerId = String(new URL(request.url).searchParams.get("sellerId") || "").trim()
  if (!sellerId || sellerId.length > 160 || /[\u0000-\u001f\u007f]/.test(sellerId)) return NextResponse.json({ ok: false, error: "INVALID_SELLER_ID" }, { status: 400, headers })
  const limited = await enforceUserMutationRateLimit(auth.userId, "marketplace/reviews:GET", 60, 60_000, { failClosed: true })
  if (limited) return limited
  const rawLimit = Number(new URL(request.url).searchParams.get("limit") || 30)
  const limit = Number.isFinite(rawLimit) ? Math.min(50, Math.max(1, Math.floor(rawLimit))) : 30
  const result = await supabaseRpc<Record<string, unknown>>("gh_marketplace_reviews_for_seller", { p_seller_id: sellerId, p_limit: limit }, { timeoutMs: 8_000 })
  if (!isRestSuccess(result)) return NextResponse.json({ ok: false, error: "REVIEWS_UNAVAILABLE" }, { status: 503, headers })
  const payload = result.data
  if (payload?.ok !== true) return NextResponse.json({ ok: false, error: String(payload?.error || "REVIEWS_UNAVAILABLE") }, { status: 503, headers })
  return NextResponse.json({ ok: true, durable: true, reviews: Array.isArray(payload.reviews) ? payload.reviews : [], count: Number(payload.count || 0), averageRating: Number(payload.averageRating || 0) }, { headers })
}

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers })
  const limited = await enforceUserMutationRateLimit(auth.userId, "marketplace/reviews:POST", 5, 60_000, { failClosed: true })
  if (limited) return limited
  const parsed = await readBoundedJson(request, 4 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers })
  const orderId = typeof parsed.value.orderId === "string" ? parsed.value.orderId.trim() : ""
  const rating = Number(parsed.value.rating)
  const reviewText = typeof parsed.value.text === "string" ? parsed.value.text.trim() : ""
  const idempotencyKey = String(request.headers.get("Idempotency-Key") || parsed.value.idempotencyKey || "").trim()
  if (!orderId || orderId.length > 160 || /[\u0000-\u001f\u007f]/.test(orderId)) return NextResponse.json({ ok: false, error: "INVALID_ORDER_ID" }, { status: 400, headers })
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || reviewText.length < 3 || reviewText.length > 2000 || /[\u0000-\u0008\u000b\u000c-\u001f\u007f]/.test(reviewText)) return NextResponse.json({ ok: false, error: "INVALID_REVIEW" }, { status: 400, headers })
  if (!/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey)) return NextResponse.json({ ok: false, error: "IDEMPOTENCY_KEY_REQUIRED" }, { status: 400, headers })
  const result = await supabaseRpc<Record<string, unknown>>("gh_marketplace_review_create", {
    p_id: securePrefixedId("mrv"), p_order_id: orderId, p_reviewer_id: auth.userId,
    p_idempotency_key: idempotencyKey, p_rating: rating, p_review_text: reviewText,
  }, { timeoutMs: 10_000 })
  if (!isRestSuccess(result)) return NextResponse.json({ ok: false, error: "REVIEW_CREATE_UNAVAILABLE" }, { status: 503, headers })
  const payload = result.data
  if (payload?.ok !== true) {
    const error = String(payload?.error || "REVIEW_CREATE_UNAVAILABLE")
    const status = error === "ORDER_NOT_FOUND" ? 404 : error === "FORBIDDEN" || error === "SELF_REVIEW_NOT_ALLOWED" ? 403 : error === "ORDER_NOT_REVIEWABLE" || error === "ORDER_ALREADY_REVIEWED" || error === "IDEMPOTENCY_CONFLICT" ? 409 : error === "INVALID_INPUT" ? 400 : 503
    return NextResponse.json({ ok: false, error }, { status, headers })
  }
  return NextResponse.json({ ok: true, durable: true, duplicate: Boolean(payload.duplicate), reviewId: String(payload.reviewId || "") }, { status: payload.duplicate ? 200 : 201, headers })
}

export async function PATCH(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers })
  const limited = await enforceUserMutationRateLimit(auth.userId, "marketplace/reviews:PATCH", 8, 60_000, { failClosed: true })
  if (limited) return limited
  const parsed = await readBoundedJson(request, 3 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers })
  const reviewId = typeof parsed.value.reviewId === "string" ? parsed.value.reviewId.trim() : ""
  const response = typeof parsed.value.response === "string" ? parsed.value.response.trim() : ""
  if (!reviewId || reviewId.length > 160 || response.length < 3 || response.length > 1000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(`${reviewId}${response}`)) return NextResponse.json({ ok: false, error: "INVALID_SELLER_RESPONSE" }, { status: 400, headers })
  const result = await supabaseRpc<Record<string, unknown>>("gh_marketplace_review_seller_response", { p_review_id: reviewId, p_seller_id: auth.userId, p_response: response }, { timeoutMs: 8_000 })
  if (!isRestSuccess(result)) return NextResponse.json({ ok: false, error: "SELLER_RESPONSE_UNAVAILABLE" }, { status: 503, headers })
  const payload = result.data
  if (payload?.ok !== true) {
    const error = String(payload?.error || "SELLER_RESPONSE_UNAVAILABLE")
    const status = error === "REVIEW_NOT_FOUND" ? 404 : error === "FORBIDDEN" ? 403 : error === "RESPONSE_ALREADY_SET" ? 409 : error === "INVALID_INPUT" ? 400 : 503
    return NextResponse.json({ ok: false, error }, { status, headers })
  }
  return NextResponse.json({ ok: true, durable: true, duplicate: Boolean(payload.duplicate) }, { headers })
}
