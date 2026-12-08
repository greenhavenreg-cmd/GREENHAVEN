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
  const { conversationId } = await ctx.params
  if (!conversationId || conversationId.length > 180) return NextResponse.json({ ok: false, error: "INVALID_CONVERSATION_ID" }, { status: 400, headers: noStore })
  if (process.env.GH_MESSAGING_EXPIRY_ENABLED !== "true") return NextResponse.json({ ok: false, error: "EXPIRY_FEATURE_DISABLED" }, { status: 503, headers: noStore })
  const result = await socialRpc("gh_messaging_expiry_get", { p_actor_id: auth.userId, p_conversation_id: conversationId })
  if (!result.ok) return NextResponse.json({ ok: false, error: "EXPIRY_POLICY_UNAVAILABLE" }, { status: 503, headers: noStore })
  const data = result.data && typeof result.data === "object" ? result.data as Record<string, unknown> : {}
  if (data.ok !== true) return NextResponse.json({ ok: false, error: String(data.error || "FORBIDDEN") }, { status: 403, headers: noStore })
  return NextResponse.json({ ok: true, durable: true, enabled: Boolean(data.enabled), retentionSeconds: data.retentionSeconds ?? null }, { headers: noStore })
}

export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: noStore })
  const { conversationId } = await ctx.params
  if (!conversationId || conversationId.length > 180) return NextResponse.json({ ok: false, error: "INVALID_CONVERSATION_ID" }, { status: 400, headers: noStore })
  if (process.env.GH_MESSAGING_EXPIRY_ENABLED !== "true") return NextResponse.json({ ok: false, error: "EXPIRY_FEATURE_DISABLED" }, { status: 503, headers: noStore })
  const rl = await checkDurableRateLimit(`msg-expiry-update:${auth.userId}`, 10, 60_000, { onUnavailable: "deny" })
  if (!rl.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rl) }, { status: durableRateLimitStatus(rl), headers: { ...noStore, "Retry-After": String(rl.retryAfterSec) } })
  const parsed = await readBoundedJson(request, 2048)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers: noStore })
  const value = parsed.value.retentionSeconds
  if (value !== null && (typeof value !== "number" || !Number.isInteger(value) || value < 3600 || value > 2592000)) return NextResponse.json({ ok: false, error: "INVALID_RETENTION" }, { status: 400, headers: noStore })
  const result = await socialRpc("gh_messaging_expiry_set", { p_actor_id: auth.userId, p_conversation_id: conversationId, p_retention_seconds: value })
  if (!result.ok) return NextResponse.json({ ok: false, error: "EXPIRY_POLICY_UNAVAILABLE" }, { status: 503, headers: noStore })
  const data = result.data && typeof result.data === "object" ? result.data as Record<string, unknown> : {}
  if (data.ok !== true) {
    const error = String(data.error || "EXPIRY_POLICY_REJECTED")
    return NextResponse.json({ ok: false, error }, { status: error === "FORBIDDEN" ? 403 : error === "ADMIN_REQUIRED" ? 403 : 400, headers: noStore })
  }
  return NextResponse.json({ ok: true, durable: true, enabled: Boolean(data.enabled), retentionSeconds: data.retentionSeconds ?? null }, { headers: noStore })
}
