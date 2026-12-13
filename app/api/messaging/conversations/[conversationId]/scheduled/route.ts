import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { socialRpc } from "@/lib/server/social/rpc"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
type Ctx = { params: Promise<{ conversationId: string }> }
const noStore = { "Cache-Control": "no-store" }

export async function GET(request: Request, ctx: Ctx) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: noStore })
  if (process.env.GH_MESSAGING_SCHEDULED_ENABLED !== "true") return NextResponse.json({ ok: false, error: "SCHEDULED_MESSAGES_DISABLED" }, { status: 503, headers: noStore })
  const { conversationId } = await ctx.params
  if (!conversationId || conversationId.length > 180) return NextResponse.json({ ok: false, error: "INVALID_CONVERSATION_ID" }, { status: 400, headers: noStore })
  const rl = await checkDurableRateLimit(`msg-schedule-read:${auth.userId}`, 30, 60_000, { onUnavailable: "deny" })
  if (!rl.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rl) }, { status: durableRateLimitStatus(rl), headers: noStore })
  const result = await socialRpc("gh_messaging_schedule_list", { p_actor_id: auth.userId, p_conversation_id: conversationId })
  if (!result.ok) return NextResponse.json({ ok: false, error: "SCHEDULE_STORE_UNAVAILABLE" }, { status: 503, headers: noStore })
  const data = result.data && typeof result.data === "object" ? result.data as Record<string, unknown> : {}
  if (data.ok !== true) return NextResponse.json({ ok: false, error: String(data.error || "FORBIDDEN") }, { status: 403, headers: noStore })
  return NextResponse.json({ ok: true, durable: true, items: Array.isArray(data.items) ? data.items : [] }, { headers: noStore })
}

export async function POST(request: Request, ctx: Ctx) {
  if (process.env.GH_MESSAGING_SCHEDULED_ENABLED !== "true") return NextResponse.json({ ok: false, error: "SCHEDULED_MESSAGES_DISABLED" }, { status: 503, headers: noStore })
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: noStore })
  const { conversationId } = await ctx.params
  if (!conversationId || conversationId.length > 180) return NextResponse.json({ ok: false, error: "INVALID_CONVERSATION_ID" }, { status: 400, headers: noStore })
  const rl = await checkDurableRateLimit(`msg-schedule-create:${auth.userId}`, 20, 60_000, { onUnavailable: "deny" })
  if (!rl.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rl) }, { status: durableRateLimitStatus(rl), headers: noStore })
  const parsed = await readBoundedJson(request, 12 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers: noStore })
  const body = parsed.value
  const text = typeof body.body === "string" ? body.body.trim() : ""
  const clientRequestId = typeof body.clientRequestId === "string" ? body.clientRequestId.trim() : ""
  const scheduledAt = typeof body.scheduledAt === "string" ? new Date(body.scheduledAt) : null
  if (!text || text.length > 8000 || !clientRequestId || clientRequestId.length > 80 || /[\u0000-\u001f\u007f]/.test(clientRequestId) || !scheduledAt || !Number.isFinite(scheduledAt.getTime())) {
    return NextResponse.json({ ok: false, error: "INVALID_SCHEDULE" }, { status: 400, headers: noStore })
  }
  const result = await socialRpc("gh_messaging_schedule_create", {
    p_actor_id: auth.userId, p_conversation_id: conversationId, p_client_request_id: clientRequestId,
    p_body: text, p_scheduled_at: scheduledAt.toISOString(),
  })
  if (!result.ok) return NextResponse.json({ ok: false, error: "SCHEDULE_STORE_UNAVAILABLE" }, { status: 503, headers: noStore })
  const data = result.data && typeof result.data === "object" ? result.data as Record<string, unknown> : {}
  if (data.ok !== true) {
    const error = String(data.error || "SCHEDULE_REJECTED")
    return NextResponse.json({ ok: false, error }, { status: error === "FORBIDDEN" ? 403 : error === "IDEMPOTENCY_CONFLICT" ? 409 : 400, headers: noStore })
  }
  return NextResponse.json({ ok: true, durable: true, schedule: data.schedule }, { status: 201, headers: noStore })
}

export async function DELETE(request: Request, ctx: Ctx) {
  if (process.env.GH_MESSAGING_SCHEDULED_ENABLED !== "true") return NextResponse.json({ ok: false, error: "SCHEDULED_MESSAGES_DISABLED" }, { status: 503, headers: noStore })
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: noStore })
  const { conversationId } = await ctx.params
  const scheduleId = new URL(request.url).searchParams.get("scheduleId") || ""
  if (!conversationId || conversationId.length > 180 || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(scheduleId)) {
    return NextResponse.json({ ok: false, error: "INVALID_SCHEDULE_ID" }, { status: 400, headers: noStore })
  }
  const rl = await checkDurableRateLimit(`msg-schedule-cancel:${auth.userId}`, 30, 60_000, { onUnavailable: "deny" })
  if (!rl.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rl) }, { status: durableRateLimitStatus(rl), headers: noStore })
  const result = await socialRpc("gh_messaging_schedule_cancel", { p_actor_id: auth.userId, p_conversation_id: conversationId, p_schedule_id: scheduleId })
  if (!result.ok) return NextResponse.json({ ok: false, error: "SCHEDULE_STORE_UNAVAILABLE" }, { status: 503, headers: noStore })
  const data = result.data && typeof result.data === "object" ? result.data as Record<string, unknown> : {}
  if (data.ok !== true) return NextResponse.json({ ok: false, error: String(data.error || "NOT_CANCELLABLE") }, { status: 409, headers: noStore })
  return NextResponse.json({ ok: true, cancelled: true }, { headers: noStore })
}
