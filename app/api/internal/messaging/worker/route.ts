import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { appendMessage } from "@/lib/server/messaging/message-store"
import { socialRpc } from "@/lib/server/social/rpc"
import { enforceOperatorMutationRateLimit } from "@/lib/server/security/operator-rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function authorized(request: Request): boolean {
  const secret = String(process.env.GH_MESSAGING_WORKER_SECRET || "")
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || ""
  if (secret.length < 32 || supplied.length !== secret.length) return false
  try { return timingSafeEqual(Buffer.from(secret), Buffer.from(supplied)) } catch { return false }
}

export async function POST(request: Request) {
  if (!authorized(request)) return NextResponse.json({ ok: false, error: "WORKER_UNAUTHORIZED" }, { status: 401, headers: { "Cache-Control": "no-store" } })
  const limited = await enforceOperatorMutationRateLimit("messaging-scheduled-worker", 20, 60_000)
  if (limited) return limited
  const claimed = process.env.GH_MESSAGING_SCHEDULED_ENABLED === "true"
    ? await socialRpc("gh_messaging_schedule_claim", { p_batch_size: 20 })
    : { ok: true, data: { ok: true, items: [] } }
  if (!claimed.ok) return NextResponse.json({ ok: false, error: "SCHEDULE_CLAIM_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store" } })
  const claimData = claimed.data && typeof claimed.data === "object" ? claimed.data as Record<string, unknown> : {}
  const items = Array.isArray(claimData.items) ? claimData.items as Array<Record<string, unknown>> : []
  let sent = 0
  let retried = 0
  let failed = 0
  for (const item of items) {
    const id = String(item.id || "")
    const leaseToken = String(item.leaseToken || "")
    const conversationId = String(item.conversationId || "")
    const senderId = String(item.senderId || "")
    const body = String(item.body || "")
    if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f-]{36}$/i.test(leaseToken) || !conversationId || !senderId || !body) continue
    const delivery = await appendMessage({ conversationId, senderId, body, clientMessageId: `scheduled_${id}` })
    if (delivery.ok) {
      // Notification fan-out is part of the scheduled-delivery completion boundary.
      // It is safe to retry because the notification RPC deduplicates by message+recipient.
      const notification = await socialRpc("gh_social_notify_message_members", {
        p_sender_id: senderId, p_conversation_id: conversationId, p_message_id: delivery.message.id,
      })
      const notificationData = notification.data && typeof notification.data === "object" ? notification.data as Record<string, unknown> : {}
      if (!notification.ok || notificationData.ok !== true) {
        await socialRpc("gh_messaging_schedule_finish", { p_schedule_id: id, p_lease_token: leaseToken, p_message_id: null, p_error_code: "NOTIFICATION_DELIVERY_UNAVAILABLE" })
        retried += 1
        continue
      }
      const finished = await socialRpc("gh_messaging_schedule_finish", { p_schedule_id: id, p_lease_token: leaseToken, p_message_id: delivery.message.id, p_error_code: null })
      if (finished.ok) sent += 1
      else retried += 1
    } else {
      const finished = await socialRpc("gh_messaging_schedule_finish", { p_schedule_id: id, p_lease_token: leaseToken, p_message_id: null, p_error_code: delivery.error.slice(0, 80) })
      const result = finished.data && typeof finished.data === "object" ? finished.data as Record<string, unknown> : {}
      if (result.status === "failed") failed += 1
      else retried += 1
    }
  }
  const expiry = process.env.GH_MESSAGING_EXPIRY_ENABLED === "true"
    ? await socialRpc("gh_messaging_expire_due", { p_batch_size: 500 })
    : { ok: false, data: null }
  const expiryData = expiry.data && typeof expiry.data === "object" ? expiry.data as Record<string, unknown> : {}
  return NextResponse.json({ ok: true, claimed: items.length, sent, retried, failed, expired: expiry.ok ? Number(expiryData.expiredCount || 0) : null, expiryWorkerAvailable: expiry.ok }, { headers: { "Cache-Control": "no-store" } })
}
