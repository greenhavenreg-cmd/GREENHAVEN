import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { humanizeRelationshipError, sanitizeTargetUserId } from "@/lib/server/social/relationship-integrity"
import { readGhcServerEnv } from "@/lib/server/economy/env"
import { nonDurableWriteResponse } from "@/lib/server/production-guard"
import { readConnectionOutboxDeliveryState } from "@/lib/server/social/connection-outbox-status"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  try {
    const auth = await resolveAuthenticatedUser(req.headers)
    if (!auth?.userId) {
      return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 })
    }
    const __rateLimited = await enforceUserMutationRateLimit(auth.userId, "connections/accept:POST", 60, 60_000, { failClosed: true })
    if (__rateLimited) return __rateLimited
    const parsedBody = await readBoundedJson(req, 4_096)
    if (!parsedBody.ok) {
      return NextResponse.json({ ok: false, error: parsedBody.error }, { status: parsedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400 })
    }
    const body = parsedBody.value as { fromUserId?: string }
    const targetCheck = sanitizeTargetUserId(body.fromUserId, auth.userId)
    if (!targetCheck.ok) {
      return NextResponse.json({ ok: false, error: targetCheck.error, message: humanizeRelationshipError(targetCheck.error) }, { status: 400, headers: { "Cache-Control": "private, no-store" } })
    }
    const fromUserId = targetCheck.targetUserId
    const env = readGhcServerEnv()
    if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
      const nd = nonDurableWriteResponse("Connection accept")
      return NextResponse.json(nd.body, { status: nd.status })
    }
    const res = await fetch(`${env.supabaseUrl}/rest/v1/rpc/ghc_connection_request_accept`, {
      method: "POST",
      headers: {
        apikey: env.supabaseServiceRoleKey,
        Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_actor_user_id: auth.userId,
        p_from_user_id: fromUserId,
      }),
    signal: AbortSignal.timeout(15_000), })
    if (!res.ok) {
      const detail = await res.text().catch(() => "")
      if (/RELATIONSHIP_BLOCKED/.test(detail)) return NextResponse.json({ ok: false, durable: false, error: "BLOCKED", message: humanizeRelationshipError("BLOCKED") }, { status: 403, headers: { "Cache-Control": "private, no-store" } })
      if (/REQUEST_NOT_FOUND/.test(detail)) return NextResponse.json({ ok: false, durable: true, error: "REQUEST_NOT_FOUND" }, { status: 404, headers: { "Cache-Control": "private, no-store" } })
      const nd = nonDurableWriteResponse("Connection accept", { extra: { detail: detail.slice(0, 160) } })
      return NextResponse.json(nd.body, { status: nd.status })
    }
    const row = await res.json().catch(() => null)
    const requestId = String(row?.id || "")
    const notificationStatus = requestId
      ? await readConnectionOutboxDeliveryState("connection.request.accepted", requestId)
      : "unavailable"
    return NextResponse.json({ ok: true, durable: true, request: row, notification: { status: notificationStatus } }, { headers: { "Cache-Control": "private, no-store" } })
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "accept_failed" },
      { status: 500 }
    )
  }
}
