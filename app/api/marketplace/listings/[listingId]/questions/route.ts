import { NextResponse } from "next/server"
import { securePrefixedId } from "@/lib/secure-id"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"
import { supabaseRpc } from "@/lib/server/supabase/rest-client"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" }

export async function GET(request: Request, context: { params: Promise<{ listingId: string }> }) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers })
  const limited = await enforceUserMutationRateLimit(auth.userId, "marketplace/listing-questions:GET", 60, 60_000, { failClosed: true })
  if (limited) return limited
  const { listingId: raw } = await context.params
  const listingId = String(raw || "").trim()
  if (!listingId || listingId.length > 160 || /[\u0000-\u001f\u007f]/.test(listingId)) return NextResponse.json({ ok: false, error: "INVALID_LISTING_ID" }, { status: 400, headers })
  const rawLimit = Number(new URL(request.url).searchParams.get("limit") || 30)
  const limit = Number.isFinite(rawLimit) ? Math.min(50, Math.max(1, Math.floor(rawLimit))) : 30
  type ListingQuestionsPayload = Record<string, unknown> & { ok?: boolean; error?: string; questions?: unknown }
  const result = await supabaseRpc<ListingQuestionsPayload>("gh_marketplace_listing_questions_list", { p_listing_id: listingId, p_limit: limit }, { timeoutMs: 8_000 })
  if (!result.ok) return NextResponse.json({ ok: false, error: "LISTING_QUESTIONS_UNAVAILABLE" }, { status: 503, headers })
  const payload = result.data
  if (payload.ok !== true) {
    const error = String(payload.error || "LISTING_QUESTIONS_UNAVAILABLE")
    return NextResponse.json({ ok: false, error }, { status: error === "LISTING_NOT_FOUND" ? 404 : 503, headers })
  }
  return NextResponse.json({ ok: true, durable: true, questions: Array.isArray(payload.questions) ? payload.questions : [] }, { headers })
}

export async function POST(request: Request, context: { params: Promise<{ listingId: string }> }) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers })
  const limited = await enforceUserMutationRateLimit(auth.userId, "marketplace/listing-questions:POST", 8, 60_000, { failClosed: true })
  if (limited) return limited
  const { listingId: raw } = await context.params
  const listingId = String(raw || "").trim()
  if (!listingId || listingId.length > 160 || /[\u0000-\u001f\u007f]/.test(listingId)) return NextResponse.json({ ok: false, error: "INVALID_LISTING_ID" }, { status: 400, headers })
  const parsed = await readBoundedJson(request, 4 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers })
  const question = typeof parsed.value.question === "string" ? parsed.value.question.trim() : ""
  const idempotencyKey = String(request.headers.get("Idempotency-Key") || parsed.value.idempotencyKey || "").trim()
  if (question.length < 8 || question.length > 1000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(question)) return NextResponse.json({ ok: false, error: "INVALID_QUESTION" }, { status: 400, headers })
  if (!/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey)) return NextResponse.json({ ok: false, error: "IDEMPOTENCY_KEY_REQUIRED" }, { status: 400, headers })
  type ListingQuestionCreatePayload = Record<string, unknown> & {
    ok?: boolean
    error?: string
    duplicate?: boolean
    questionId?: string
    status?: string
  }
  const result = await supabaseRpc<ListingQuestionCreatePayload>("gh_marketplace_listing_question_create", {
    p_id: securePrefixedId("mqa"), p_listing_id: listingId, p_buyer_id: auth.userId,
    p_idempotency_key: idempotencyKey, p_question: question,
  }, { timeoutMs: 8_000 })
  if (!result.ok) return NextResponse.json({ ok: false, error: "LISTING_QUESTION_CREATE_UNAVAILABLE" }, { status: 503, headers })
  const payload = result.data
  if (payload.ok !== true) {
    const error = String(payload.error || "LISTING_QUESTION_CREATE_UNAVAILABLE")
    const status = error === "LISTING_NOT_AVAILABLE" ? 404 : error === "CANNOT_QUESTION_OWN_LISTING" ? 409 : error === "INVALID_INPUT" || error === "IDEMPOTENCY_CONFLICT" ? 400 : 503
    return NextResponse.json({ ok: false, error }, { status, headers })
  }
  return NextResponse.json({ ok: true, durable: true, duplicate: Boolean(payload.duplicate), questionId: String(payload.questionId || ""), status: String(payload.status || "open") }, { status: payload.duplicate ? 200 : 201, headers })
}
