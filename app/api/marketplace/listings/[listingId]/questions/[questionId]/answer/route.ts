import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"
import { supabaseRpc } from "@/lib/server/supabase/rest-client"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request, context: { params: Promise<{ listingId: string; questionId: string }> }) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401 })
  const limited = await enforceUserMutationRateLimit(auth.userId, "marketplace/listing-question-answer:POST", 20, 60_000, { failClosed: true })
  if (limited) return limited
  const { listingId, questionId } = await context.params
  if (!listingId || listingId.length > 160 || !questionId || questionId.length > 160 || /[\u0000-\u001f\u007f]/.test(`${listingId}${questionId}`)) return NextResponse.json({ ok: false, error: "INVALID_QUESTION_REFERENCE" }, { status: 400 })
  const parsed = await readBoundedJson(request, 4 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.error === "REQUEST_TOO_LARGE" ? 413 : 400 })
  const answer = typeof parsed.value.answer === "string" ? parsed.value.answer.trim() : ""
  if (answer.length < 2 || answer.length > 1000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(answer)) return NextResponse.json({ ok: false, error: "INVALID_ANSWER" }, { status: 400 })
  type ListingQuestionAnswerPayload = Record<string, unknown> & {
    ok?: boolean
    error?: string
    duplicate?: boolean
    status?: string
  }
  const result = await supabaseRpc<ListingQuestionAnswerPayload>("gh_marketplace_listing_question_answer", { p_question_id: questionId, p_listing_id: listingId, p_seller_id: auth.userId, p_answer: answer }, { timeoutMs: 8_000 })
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: "LISTING_QUESTION_ANSWER_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "private, no-store" } })
  }
  const payload = result.data
  if (payload.ok !== true) {
    const error = String(payload.error || "LISTING_QUESTION_ANSWER_UNAVAILABLE")
    const status = error === "QUESTION_NOT_FOUND" ? 404 : error === "FORBIDDEN" ? 403 : error === "ANSWER_ALREADY_SET" ? 409 : error === "INVALID_INPUT" ? 400 : 503
    return NextResponse.json({ ok: false, error }, { status, headers: { "Cache-Control": "private, no-store" } })
  }
  return NextResponse.json({ ok: true, durable: true, duplicate: Boolean(payload.duplicate), status: String(payload.status || "answered") }, { headers: { "Cache-Control": "private, no-store" } })
}
