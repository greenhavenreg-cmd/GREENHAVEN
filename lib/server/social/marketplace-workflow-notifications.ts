/**
 * Server-side, idempotent notification bridge for marketplace lifecycle events.
 * Notifications are informational only: this module never changes an order,
 * offer, inventory reservation, refund, payment, wallet or ledger record.
 */
import { emitSocialNotification } from "@/lib/server/social/notifications"

export type MarketplaceNoticeKind =
  | "offer_received"
  | "offer_updated"
  | "order_created"
  | "return_opened"
  | "return_resolved"

const COPY: Record<MarketplaceNoticeKind, { title: string; body: string }> = {
  offer_received: { title: "New marketplace offer", body: "A buyer has made an offer on your listing. Review it in your seller workspace." },
  offer_updated: { title: "Marketplace offer updated", body: "There is an update to your offer. Open Marketplace to review the latest status." },
  order_created: { title: "New marketplace order", body: "A buyer placed an order. Review the order and its payment status in your seller workspace." },
  return_opened: { title: "Buyer protection case opened", body: "A buyer opened a protection case. Review the case and respond in your seller workspace." },
  return_resolved: { title: "Buyer protection case updated", body: "The seller responded to your buyer-protection case. Review the response and next steps." },
}

const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9:_-]{2,159}$/

export async function notifyMarketplaceWorkflow(input: {
  kind: MarketplaceNoticeKind
  recipientUserId: unknown
  actorUserId: unknown
  resourceId: unknown
  action?: string
}): Promise<{ status: "delivered" | "unavailable" | "not_applicable" }> {
  const recipient = typeof input.recipientUserId === "string" ? input.recipientUserId.trim() : ""
  const actor = typeof input.actorUserId === "string" ? input.actorUserId.trim() : ""
  const resource = typeof input.resourceId === "string" ? input.resourceId.trim() : ""
  if (!SAFE_ID.test(recipient) || !SAFE_ID.test(actor) || !SAFE_ID.test(resource)) return { status: "not_applicable" }
  if (recipient === actor) return { status: "not_applicable" }
  const copy = COPY[input.kind]
  try {
    const delivered = await emitSocialNotification({
      recipientUserId: recipient,
      actorUserId: actor,
      type: "marketplace_order",
      entityType: "none",
      title: copy.title,
      body: copy.body,
      dedupeKey: `marketplace:${input.kind}:${resource}:${recipient}`,
      metadata: {
        kind: `marketplace_${input.kind}`,
        resourceId: resource,
        ...(input.action ? { action: input.action.slice(0, 32) } : {}),
      },
    })
    return { status: delivered ? "delivered" : "unavailable" }
  } catch {
    return { status: "unavailable" }
  }
}
