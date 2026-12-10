/**
 * POST /api/connections/request
 * Durable connection request + intents (requires migration applied).
 * Does not replace session graph — dual-writes when DB available.
 */
import { NextResponse } from "next/server"
import { humanizeRelationshipError, sanitizeTargetUserId } from "@/lib/server/social/relationship-integrity"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { readGhcServerEnv } from "@/lib/server/economy/env"
import { validateConnectionIntents } from "@/lib/domains/adapters/unified-connection-request"
import { nonDurableWriteResponse } from "@/lib/server/production-guard"
import { readConnectionOutboxDeliveryState } from "@/lib/server/social/connection-outbox-status"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"
import { checkDurableRateLimit } from "@/lib/server/security/control-plane"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  try {
    const auth = await resolveAuthenticatedUser(req.headers)
    if (!auth?.userId) {
      return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 })
    }
    const __rateLimited = await enforceUserMutationRateLimit(auth.userId, "connections/request:POST", 60, 60_000, { failClosed: true })
    if (__rateLimited) return __rateLimited
    const parsedBody = await readBoundedJson(req, 8 * 1024)
    if (!parsedBody.ok) {
      return NextResponse.json(
        { ok: false, error: parsedBody.error },
        { status: parsedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400 },
      )
    }
    const body = parsedBody.value as {
      toUserId?: string
      intents?: string[]
      note?: string
      source?: string
    }
    if (typeof body.toUserId !== "string") {
      return NextResponse.json({ ok: false, error: "INVALID_PAIR" }, { status: 400 })
    }
    const targetCheck = sanitizeTargetUserId(body.toUserId, auth.userId)
    if (!targetCheck.ok) {
      return NextResponse.json({ ok: false, error: targetCheck.error, message: humanizeRelationshipError(targetCheck.error) }, { status: 400, headers: { "Cache-Control": "private, no-store" } })
    }
    const toUserId = targetCheck.targetUserId
    if (body.note !== undefined && (typeof body.note !== "string" || body.note.length > 500)) {
      return NextResponse.json({ ok: false, error: "INVALID_NOTE" }, { status: 400 })
    }
    if (body.source !== undefined && (typeof body.source !== "string" || body.source.length > 80)) {
      return NextResponse.json({ ok: false, error: "INVALID_SOURCE" }, { status: 400 })
    }
    const validated = validateConnectionIntents(body.intents || [])
    if (!validated.ok) {
      return NextResponse.json({ ok: false, error: validated.error }, { status: 400 })
    }
    const intents = validated.intents
    const source = typeof body.source === "string" && ["discover", "match", "matches", "profile", "notification", "community", "search", "introduction"].includes(body.source) ? body.source : "discover"
    // Relationship state is re-checked server-side when durable RPCs exist; never trust client "already connected"
    const env = readGhcServerEnv()
    if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
      const nd = nonDurableWriteResponse("Connection request", {
        extra: {
          message: "SERVER_DB_UNAVAILABLE — session graph remains authority until migration + env",
          intents,
        },
      })
      return NextResponse.json(nd.body, { status: nd.status })
    }

    const res = await fetch(`${env.supabaseUrl}/rest/v1/rpc/ghc_connection_request_upsert`, {
      method: "POST",
      headers: {
        apikey: env.supabaseServiceRoleKey,
        Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_from_user_id: auth.userId,
        p_to_user_id: toUserId,
        p_intents: intents,
        p_note: typeof body.note === "string" ? body.note.replace(/[\u0000-\u001f\u007f]/g, " ").trim() || null : null,
        p_source: source,
      }),
    signal: AbortSignal.timeout(15_000), })

    if (!res.ok) {
      const text = await res.text().catch(() => "")
      if (/RELATIONSHIP_BLOCKED/.test(text)) return NextResponse.json({ ok: false, durable: false, error: "BLOCKED", message: humanizeRelationshipError("BLOCKED") }, { status: 403, headers: { "Cache-Control": "private, no-store" } })
      if (/ALREADY_CONNECTED/.test(text)) return NextResponse.json({ ok: false, durable: false, error: "ALREADY_CONNECTED", message: humanizeRelationshipError("ALREADY_CONNECTED") }, { status: 409, headers: { "Cache-Control": "private, no-store" } })
      if (/INCOMING_REQUEST_EXISTS|PENDING_EXISTS/.test(text)) return NextResponse.json({ ok: false, durable: false, error: "PENDING_EXISTS", message: humanizeRelationshipError("PENDING_EXISTS") }, { status: 409, headers: { "Cache-Control": "private, no-store" } })
      // Function missing until migration applied
      const nd = nonDurableWriteResponse("Connection request", {
        extra: {
          message: "RPC_UNAVAILABLE",
          detail: text.slice(0, 200),
          intents,
        },
      })
      return NextResponse.json(nd.body, { status: nd.status })
    }
    const row = await res.json().catch(() => null)
    const requestId = String(row?.id || "")
    const notificationStatus = requestId
      ? await readConnectionOutboxDeliveryState("connection.request.created", requestId)
      : "unavailable"
    return NextResponse.json({ ok: true, durable: true, request: row, intents, notification: { status: notificationStatus } }, { headers: { "Cache-Control": "private, no-store" } })
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "request_failed" },
      { status: 500 }
    )
  }
}


/** List pending connection requests for the authenticated user (incoming + outgoing). */
export async function GET(req: Request) {
  try {
    const auth = await resolveAuthenticatedUser(req.headers)
    if (!auth?.userId) {
      return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 })
    }
    const readLimit = await checkDurableRateLimit(`connections-request-list:${auth.userId}`, 90, 60_000, { onUnavailable: "deny" })
    if (!readLimit.ok) return NextResponse.json({ ok: false, error: readLimit.unavailable ? "RATE_LIMIT_UNAVAILABLE" : "RATE_LIMITED", retryAfterSec: readLimit.retryAfterSec }, { status: readLimit.unavailable ? 503 : 429, headers: { "Cache-Control": "private, no-store", "Retry-After": String(readLimit.retryAfterSec) } })
    const env = readGhcServerEnv()
    if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
      return NextResponse.json({ ok: false, durable: false, incoming: [], outgoing: [], error: "DB_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "private, no-store" } })
    }
    const uid = auth.userId
    const base = env.supabaseUrl.replace(/\/$/, "")
    const headers = {
      apikey: env.supabaseServiceRoleKey,
      Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
      Accept: "application/json",
    }
    // Incoming: to_user_id = me, pending
    // status pending (and legacy open/requested if present)
    const statusFilter = "status=in.(pending,open,requested)"
    const inUrl =
      `${base}/rest/v1/ghc_connection_requests` +
      `?to_user_id=eq.${encodeURIComponent(uid)}&${statusFilter}&select=*&order=created_at.desc&limit=50`
    const outUrl =
      `${base}/rest/v1/ghc_connection_requests` +
      `?from_user_id=eq.${encodeURIComponent(uid)}&${statusFilter}&select=*&order=created_at.desc&limit=50`
    const blockUrl = `${base}/rest/v1/ghc_user_blocks?or=(blocker_id.eq.${encodeURIComponent(uid)},blocked_id.eq.${encodeURIComponent(uid)})&select=blocker_id,blocked_id&limit=1001`
    const [inRes, outRes, blockRes] = await Promise.all([
      fetch(inUrl, { headers, cache: "no-store", signal: AbortSignal.timeout(15_000), }),
      fetch(outUrl, { headers, cache: "no-store", signal: AbortSignal.timeout(15_000), }),
      fetch(blockUrl, { headers, cache: "no-store", signal: AbortSignal.timeout(15_000), }),
    ])
    if (!inRes.ok || !outRes.ok || !blockRes.ok) {
      return NextResponse.json({ ok: false, durable: false, incoming: [], outgoing: [], error: "QUERY_FAILED" }, { status: 503, headers: { "Cache-Control": "private, no-store" } })
    }
    const incomingRows = (await inRes.json().catch(() => [])) as Array<Record<string, unknown>>
    const outgoingRows = (await outRes.json().catch(() => [])) as Array<Record<string, unknown>>
    const blockRows = (await blockRes.json().catch(() => [])) as Array<{ blocker_id?: unknown; blocked_id?: unknown }>
    if (!Array.isArray(incomingRows) || !Array.isArray(outgoingRows) || !Array.isArray(blockRows) || blockRows.length > 1000) {
      return NextResponse.json({ ok: false, durable: false, error: "RELATIONSHIP_STATE_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "private, no-store" } })
    }
    const blocked = new Set<string>()
    for (const row of blockRows) {
      const blocker = String(row.blocker_id || ""), blockedId = String(row.blocked_id || "")
      if (blocker === uid && blockedId) blocked.add(blockedId)
      if (blockedId === uid && blocker) blocked.add(blocker)
    }
    const mapRow = (row: Record<string, unknown>, direction: "incoming" | "outgoing") => ({
      id: String(row.id || ""),
      fromUserId: String(row.from_user_id || ""),
      toUserId: String(row.to_user_id || ""),
      direction,
      status: String(row.status || "pending"),
      intents: Array.isArray(row.intents) ? row.intents : [],
      note: row.note ? String(row.note) : undefined,
      source: row.source ? String(row.source) : undefined,
      createdAt: row.created_at ? new Date(String(row.created_at)).getTime() : Date.now(),
    })
    const incoming = incomingRows.map((r) => mapRow(r, "incoming")).filter((row) => row.fromUserId && !blocked.has(row.fromUserId))
    const outgoing = outgoingRows.map((r) => mapRow(r, "outgoing")).filter((row) => row.toUserId && !blocked.has(row.toUserId))
    return NextResponse.json({ ok: true, durable: true, incoming, outgoing }, { headers: { "Cache-Control": "private, no-store" } })
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "list_failed" },
      { status: 500 }
    )
  }
}
