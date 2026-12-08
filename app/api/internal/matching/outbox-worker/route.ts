import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { runOutboxBatch, type OutboxEvent } from "@/lib/server/outbox/transactional-outbox"
import { emitSocialNotification } from "@/lib/server/social/notifications"
import { supabaseRest } from "@/lib/server/supabase/rest-client"
import { socialDomainOutboxHandler } from "@/lib/server/outbox/social-domain-events"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 30
const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache" }

function authorized(request: Request) {
  const secret = String(process.env.CRON_SECRET || "")
  if (secret.length < 32) return false
  const supplied = String(request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "")
  const a = Buffer.from(secret, "utf8")
  const b = Buffer.from(supplied, "utf8")
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b)
}

async function deliverMatchingSignal(event: OutboxEvent) {
  const payload = event.payload || {}
  const actorUserId = typeof payload.actorUserId === "string" ? payload.actorUserId : ""
  const targetUserId = typeof payload.targetUserId === "string" ? payload.targetUserId : ""
  const signal = payload.signal === "superlike" ? "superlike" : payload.signal === "like" ? "like" : ""
  if (!actorUserId || !targetUserId || actorUserId === targetUserId || !signal) {
    throw Object.assign(new Error("INVALID_MATCHING_EVENT"), { code: "INVALID_MATCHING_EVENT" })
  }
  // Re-read authoritative state at delivery time. A queued like may have been
  // superseded by a pass, or either account may have blocked the other while
  // the event was waiting for a worker. Stale events are safely acknowledged.
  const [current, reverse, blocks] = await Promise.all([
    supabaseRest<Array<{ signal?: string }>>(
      `ghc_match_signals?from_user_id=eq.${encodeURIComponent(actorUserId)}` +
        `&to_user_id=eq.${encodeURIComponent(targetUserId)}&select=signal&limit=1`,
      { timeoutMs: 8_000 },
    ),
    supabaseRest<unknown[]>(
      `ghc_match_signals?from_user_id=eq.${encodeURIComponent(targetUserId)}` +
        `&to_user_id=eq.${encodeURIComponent(actorUserId)}&signal=in.(like,superlike)&select=id&limit=1`,
      { timeoutMs: 8_000 },
    ),
    supabaseRest<unknown[]>(
      `ghc_user_blocks?or=(and(blocker_id.eq.${encodeURIComponent(actorUserId)},blocked_id.eq.${encodeURIComponent(targetUserId)}),and(blocker_id.eq.${encodeURIComponent(targetUserId)},blocked_id.eq.${encodeURIComponent(actorUserId)}))&select=blocker_id&limit=1`,
      { timeoutMs: 8_000 },
    ),
  ])
  if (!current.ok || !Array.isArray(current.data) || !reverse.ok || !Array.isArray(reverse.data)
    || !blocks.ok || !Array.isArray(blocks.data)) {
    throw Object.assign(new Error("MATCH_STATE_UNAVAILABLE"), { code: "MATCH_STATE_UNAVAILABLE" })
  }
  if (!["like", "superlike"].includes(String(current.data[0]?.signal || "")) || blocks.data.length > 0) return
  const mutual = reverse.data.length > 0
  const pairKey = [actorUserId, targetUserId].sort().join(":")
  const deliveries = mutual
    ? await Promise.all([
        emitSocialNotification({ recipientUserId: targetUserId, actorUserId, type: "follow", entityType: "user", entityId: actorUserId, title: "It's a Match", body: "You both expressed interest on GreenHaven", dedupeKey: `match_mutual:${pairKey}:${targetUserId}`, metadata: { kind: "match_mutual" } }),
        emitSocialNotification({ recipientUserId: actorUserId, actorUserId: targetUserId, type: "follow", entityType: "user", entityId: targetUserId, title: "It's a Match", body: "You both expressed interest on GreenHaven", dedupeKey: `match_mutual:${pairKey}:${actorUserId}`, metadata: { kind: "match_mutual" } }),
      ])
    : [await emitSocialNotification({ recipientUserId: targetUserId, actorUserId, type: "follow", entityType: "user", entityId: actorUserId, title: "New interest", body: "Someone liked your profile", dedupeKey: `match_like:${actorUserId}:${targetUserId}`, metadata: { kind: "match_like", signal } })]
  if (deliveries.some((ok) => !ok)) throw Object.assign(new Error("MATCH_NOTIFICATION_CREATE_FAILED"), { code: "MATCH_NOTIFICATION_CREATE_FAILED" })
}

export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401, headers })
  const result = await runOutboxBatch({
    "matching.signal.recorded": deliverMatchingSignal,
    "connection.request.created": socialDomainOutboxHandler,
    "connection.request.accepted": socialDomainOutboxHandler,
    "community.invitation.created": socialDomainOutboxHandler,
    "community.membership.approved": socialDomainOutboxHandler,
    "community.membership.removed": socialDomainOutboxHandler,
    "chat.message.sent": socialDomainOutboxHandler,
    "chat.group.invited": socialDomainOutboxHandler,
    "chat.message.recalled": socialDomainOutboxHandler,
    "wallet.ghc.transfer.completed": socialDomainOutboxHandler,
    "wallet.ghc.transfer.reversed": socialDomainOutboxHandler,
    "rewards.claim.completed": socialDomainOutboxHandler,
    "membership.entitlement.activated": socialDomainOutboxHandler,
    "membership.entitlement.renewed": socialDomainOutboxHandler,
    "payments.pi.intent.completed": socialDomainOutboxHandler,
    "payments.pi.intent.refunded": socialDomainOutboxHandler,
  }, 25)
  return NextResponse.json(result, { status: result.ok ? 200 : 503, headers })
}
