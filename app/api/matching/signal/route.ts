import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { readGhcServerEnv } from "@/lib/server/economy/env"
import { checkDurableRateLimit } from "@/lib/server/security/control-plane"
import { nonDurableWriteResponse } from "@/lib/server/production-guard"
import { supabaseRpc } from "@/lib/server/supabase/rest-client"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { humanizeRelationshipError, sanitizeTargetUserId } from "@/lib/server/social/relationship-integrity"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * POST /api/matching/signal
 * Body: { targetUserId: string, signal: "like" | "pass" | "superlike" }
 * Actor is always the session user. Never trusts client fromUserId.
 */
export async function POST(req: Request) {
  try {
    const auth = await resolveAuthenticatedUser(req.headers)
    if (!auth?.userId) {
      return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 })
    }

    const rl = await checkDurableRateLimit(`match-signal:${auth.userId}`, 60, 60_000, { onUnavailable: "deny" })
    if (!rl.ok) return NextResponse.json({ ok: false, error: rl.unavailable ? "RATE_LIMIT_UNAVAILABLE" : "RATE_LIMITED", retryAfterSec: rl.retryAfterSec }, { status: rl.unavailable ? 503 : 429, headers: { "Cache-Control": "no-store", "Retry-After": String(rl.retryAfterSec) } })

    const parsedBody = await readBoundedJson(req, 4 * 1024)
    if (!parsedBody.ok) {
      return NextResponse.json(
        { ok: false, error: parsedBody.error },
        { status: parsedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400 },
      )
    }
    const body = parsedBody.value
    if (typeof body.targetUserId !== "string" || typeof body.signal !== "string") {
      return NextResponse.json({ ok: false, error: "INVALID_SIGNAL" }, { status: 400 })
    }
    const targetUserId = body.targetUserId.trim()
    const signal = body.signal.trim().toLowerCase()
    const targetCheck = sanitizeTargetUserId(targetUserId, auth.userId)
    if (!targetCheck.ok) {
      return NextResponse.json(
        { ok: false, error: targetCheck.error, message: humanizeRelationshipError(targetCheck.error) },
        { status: 400, headers: { "Cache-Control": "no-store, private" } }
      )
    }
    const safeTarget = targetCheck.targetUserId

    if (!["like", "pass", "superlike"].includes(signal)) {
      return NextResponse.json({ ok: false, error: "INVALID_SIGNAL" }, { status: 400 })
    }

    // Block policy is enforced atomically inside ghc_match_signal_upsert.
    // The database RPC and gh_block_set share the same pair advisory lock, so a
    // concurrent block cannot race between a preflight read and this write.

    const env = readGhcServerEnv()
    if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
      const nd = nonDurableWriteResponse("Match signal")
      return NextResponse.json(nd.body, { status: nd.status })
    }

    const upsert = await supabaseRpc("ghc_match_signal_upsert", {
      p_from_user_id: auth.userId,
      p_to_user_id: safeTarget,
      p_signal: signal,
    }, { timeoutMs: 10_000 })

    if (!upsert.ok) {
      const rpcBody = upsert.body && typeof upsert.body === "object" ? upsert.body as Record<string, unknown> : {}
      const rpcMessage = String(rpcBody.message || rpcBody.details || rpcBody.code || "")
      if (rpcMessage.includes("RELATIONSHIP_BLOCKED")) {
        return NextResponse.json({ ok: false, durable: false, error: "RELATIONSHIP_BLOCKED" }, { status: 403, headers: { "Cache-Control": "private, no-store" } })
      }
      if (rpcMessage.includes("INVALID_PAIR") || rpcMessage.includes("INVALID_SIGNAL")) {
        return NextResponse.json({ ok: false, durable: false, error: "INVALID_SIGNAL" }, { status: 400, headers: { "Cache-Control": "private, no-store" } })
      }
      const nd = nonDurableWriteResponse("Match signal", {
        extra: { message: "RPC_UNAVAILABLE", detail: upsert.error },
      })
      return NextResponse.json(nd.body, { status: nd.status, headers: { "Cache-Control": "private, no-store" } })
    }

    const row = upsert.data
    // RUN598: the database RPC enqueues the notification event in the same
    // transaction as the signal write. Delivery is asynchronous and retryable.
    return NextResponse.json({
      ok: true,
      durable: true,
      notificationQueued: signal === "like" || signal === "superlike",
      signal,
      targetUserId,
      row,
    }, { headers: { "Cache-Control": "private, no-store" } })
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "signal_failed" },
      { status: 500 }
    )
  }
}
