/**
 * Strict allowlist for notification events emitted from the transactional domain outbox.
 * Event producers MUST enqueue inside the same database transaction as the domain mutation.
 * This consumer is informational only: it never moves funds or grants entitlements.
 */
import { emitSocialNotification, type SocialNotificationType } from "@/lib/server/social/notifications"
import { supabaseRpc } from "@/lib/server/supabase/rest-client"
import type { OutboxEvent, OutboxHandler } from "@/lib/server/outbox/transactional-outbox"

const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9:_-]{2,159}$/
const SAFE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type EventSpec = {
  aggregate: string
  type: SocialNotificationType
  title: string
  body: string
  resourceField: string
  metadataKind: string
  financial?: "ghc" | "reward" | "membership" | "pi"
}

const EVENT_SPECS: Record<string, EventSpec> = {
  "connection.request.created": { aggregate: "connection_request", type: "connection", title: "Connection request", body: "Someone sent you a connection request on GreenHaven.", resourceField: "requestId", metadataKind: "connection_request_created" },
  "connection.request.accepted": { aggregate: "connection_request", type: "connection", title: "Connection accepted", body: "Your GreenHaven connection request was accepted.", resourceField: "requestId", metadataKind: "connection_request_accepted" },
  "community.invitation.created": { aggregate: "community_invitation", type: "community_invite", title: "Community invitation", body: "You have been invited to join a GreenHaven community.", resourceField: "invitationId", metadataKind: "community_invitation" },
  "community.membership.approved": { aggregate: "community_membership", type: "community_join", title: "Community membership updated", body: "Your membership status in a community has changed.", resourceField: "membershipId", metadataKind: "community_membership_approved" },
  "community.membership.removed": { aggregate: "community_membership", type: "system", title: "Community membership updated", body: "Your community membership status has changed.", resourceField: "membershipId", metadataKind: "community_membership_removed" },
  "chat.message.sent": { aggregate: "conversation_message", type: "system", title: "New message", body: "You have a new message in GreenHaven Chat.", resourceField: "messageId", metadataKind: "chat_message" },
  "chat.group.invited": { aggregate: "conversation", type: "community_invite", title: "Group conversation invitation", body: "You have been invited to a group conversation.", resourceField: "conversationId", metadataKind: "chat_group_invitation" },
  "chat.message.recalled": { aggregate: "conversation_message", type: "system", title: "Message recalled", body: "A message in your conversation was recalled.", resourceField: "messageId", metadataKind: "chat_message_recalled" },
  "wallet.ghc.transfer.completed": { aggregate: "ghc_transfer", type: "system", title: "GHC transfer received", body: "A GHC transfer has been confirmed in your transaction history.", resourceField: "referenceId", metadataKind: "ghc_transfer_completed", financial: "ghc" },
  "wallet.ghc.transfer.reversed": { aggregate: "ghc_transfer", type: "system", title: "GHC transfer reversed", body: "A GHC transfer reversal has been recorded in your transaction history.", resourceField: "referenceId", metadataKind: "ghc_transfer_reversed", financial: "ghc" },
  "rewards.claim.completed": { aggregate: "reward_claim", type: "system", title: "Reward claim completed", body: "Your reward claim has been recorded in your transaction history.", resourceField: "transactionId", metadataKind: "reward_claim_completed", financial: "reward" },
  "membership.entitlement.activated": { aggregate: "membership_entitlement", type: "system", title: "Membership activated", body: "Your membership entitlement is active.", resourceField: "entitlementId", metadataKind: "membership_activated", financial: "membership" },
  "membership.entitlement.renewed": { aggregate: "membership_entitlement", type: "system", title: "Membership renewed", body: "Your membership renewal has been confirmed.", resourceField: "entitlementId", metadataKind: "membership_renewed", financial: "membership" },
  "payments.pi.intent.completed": { aggregate: "pi_payment_intent", type: "system", title: "Pi payment completed", body: "Your Pi payment has been verified and recorded.", resourceField: "paymentIntentId", metadataKind: "pi_payment_completed", financial: "pi" },
  "payments.pi.intent.refunded": { aggregate: "pi_payment_intent", type: "system", title: "Pi payment refund recorded", body: "A refund has been verified and recorded for your Pi payment.", resourceField: "paymentIntentId", metadataKind: "pi_payment_refunded", financial: "pi" },
}

function validText(value: unknown, max = 160): value is string {
  return typeof value === "string" && value.trim().length >= 3 && value.trim().length <= max && !/[\u0000-\u001f\u007f]/.test(value)
}

export type NormalizedSocialOutboxEvent = {
  spec: EventSpec
  recipientUserId: string
  actorUserId: string
  resourceId: string
  referenceId?: string
  asset?: "GHC" | "PI"
}

/** Validate producer, aggregate, immutable event identity and verified financial evidence. */
export function normalizeSocialOutboxEvent(event: OutboxEvent): NormalizedSocialOutboxEvent | null {
  if (!event || !SAFE_UUID.test(String(event.event_id || "")) || !validText(event.idempotency_key, 200)) return null
  const spec = EVENT_SPECS[event.event_type]
  if (!spec || event.aggregate_type !== spec.aggregate) return null
  const payload = event.payload && typeof event.payload === "object" && !Array.isArray(event.payload) ? event.payload : {}
  const recipientUserId = typeof payload.recipientUserId === "string" ? payload.recipientUserId.trim() : ""
  const actorUserId = typeof payload.actorUserId === "string" ? payload.actorUserId.trim() : ""
  const resourceId = typeof payload[spec.resourceField] === "string" ? String(payload[spec.resourceField]).trim() : ""
  if (!SAFE_ID.test(recipientUserId) || !SAFE_ID.test(actorUserId) || !SAFE_ID.test(resourceId) || !SAFE_ID.test(String(event.aggregate_id || "")) || recipientUserId === actorUserId) return null

  let referenceId: string | undefined
  let asset: "GHC" | "PI" | undefined
  if (spec.financial === "ghc") {
    if (payload.asset !== "GHC" || payload.ledgerStatus !== "committed" || !validText(payload.verifiedTransactionId) || !validText(payload.referenceId)) return null
    referenceId = String(payload.referenceId)
    asset = "GHC"
  } else if (spec.financial === "reward") {
    if (payload.ledgerStatus !== "committed" || !validText(payload.verifiedTransactionId) || !validText(payload.transactionId)) return null
    referenceId = String(payload.transactionId)
    asset = payload.asset === "PI" ? "PI" : payload.asset === "GHC" ? "GHC" : undefined
    if (!asset) return null
  } else if (spec.financial === "membership") {
    if (payload.entitlementStatus !== "active" || !validText(payload.purchaseReference)) return null
    if (payload.paymentProvider === "pi" && (payload.paymentStatus !== "completed" || !validText(payload.providerVerificationId))) return null
    if (payload.paymentProvider === "ghc" && (payload.ledgerStatus !== "committed" || !validText(payload.verifiedTransactionId))) return null
    if (payload.paymentProvider !== "pi" && payload.paymentProvider !== "ghc" && payload.paymentProvider !== "comp") return null
    referenceId = String(payload.purchaseReference)
    asset = payload.paymentProvider === "pi" ? "PI" : payload.paymentProvider === "ghc" ? "GHC" : undefined
  } else if (spec.financial === "pi") {
    if (payload.paymentStatus !== (event.event_type.endsWith("refunded") ? "refunded" : "completed") || !validText(payload.providerVerificationId) || !validText(payload.paymentIntentId)) return null
    referenceId = String(payload.paymentIntentId)
    asset = "PI"
  }
  return { spec, recipientUserId, actorUserId, resourceId, referenceId, asset }
}

function notificationDedupeKey(event: OutboxEvent, normalized: NormalizedSocialOutboxEvent): string {
  if (event.event_type === "connection.request.created") return `connection_request:${normalized.actorUserId}:${normalized.recipientUserId}`
  if (event.event_type === "connection.request.accepted") return `connection_accept:${normalized.recipientUserId}:${normalized.actorUserId}`
  // These two event families already have server-side notification bridges.
  // Reuse their canonical keys so the outbox worker and the post-RPC bridge
  // converge on one notification row regardless of which path wins the race.
  if (event.event_type === "community.invitation.created") {
    return `community-invite:${normalized.resourceId}:${normalized.recipientUserId}`
  }
  if (event.event_type === "chat.group.invited") {
    return `messaging-group-invite:${normalized.resourceId}:${normalized.recipientUserId}`
  }
  return `domain-outbox:${event.event_id}:${normalized.recipientUserId}`
}

export const socialDomainOutboxHandler: OutboxHandler = async (event) => {
  const normalized = normalizeSocialOutboxEvent(event)
  if (!normalized) throw Object.assign(new Error("SOCIAL_OUTBOX_EVENT_INVALID"), { code: "SOCIAL_OUTBOX_EVENT_INVALID" })
  const { spec, recipientUserId, actorUserId, resourceId, referenceId, asset } = normalized
  if (event.event_type.startsWith("connection.request.")) {
    // This RPC acquires the same pair advisory lock as block/accept/request and
    // verifies current request + context state in the same transaction as the
    // notification insert. A later block therefore cannot race a stale notice.
    const result = await supabaseRpc("gh_connection_notification_create", {
      p_request_id: resourceId,
      p_event_type: event.event_type,
    }, { timeoutMs: 15_000 })
    // Narrow the discriminated union before reading its success-only `data` field.
    if (!result.ok) {
      throw Object.assign(new Error("CONNECTION_NOTIFICATION_UNAVAILABLE"), { code: "CONNECTION_NOTIFICATION_UNAVAILABLE" })
    }
    const data = result.data && typeof result.data === "object" ? result.data as Record<string, unknown> : null
    if (!data || data.ok === false) {
      throw Object.assign(new Error("CONNECTION_NOTIFICATION_UNAVAILABLE"), { code: "CONNECTION_NOTIFICATION_UNAVAILABLE" })
    }
    return
  }
  const delivered = await emitSocialNotification({
    recipientUserId,
    actorUserId,
    type: spec.type,
    entityType: event.event_type.startsWith("connection.request.") ? "user" : "none",
    ...(event.event_type.startsWith("connection.request.") ? { entityId: actorUserId } : {}),
    title: spec.title,
    body: spec.body,
    dedupeKey: notificationDedupeKey(event, normalized),
    metadata: {
      kind: spec.metadataKind,
      resourceId,
      outboxEventId: event.event_id,
      ...(referenceId ? { verifiedReferenceId: referenceId } : {}),
      ...(asset ? { asset } : {}),
    },
  })
  if (!delivered) throw Object.assign(new Error("SOCIAL_NOTIFICATION_UNAVAILABLE"), { code: "SOCIAL_NOTIFICATION_UNAVAILABLE" })
}

export const SOCIAL_DOMAIN_OUTBOX_EVENT_TYPES = Object.freeze(Object.keys(EVENT_SPECS))
