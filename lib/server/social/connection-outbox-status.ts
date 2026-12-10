import { supabaseRpc } from "@/lib/server/supabase/rest-client"

export type ConnectionOutboxDeliveryState = "queued" | "processed" | "suppressed" | "needs_recovery" | "unavailable"

/** Read-only confirmation that the trigger atomically created the connection event. */
export async function readConnectionOutboxDeliveryState(
  eventType: "connection.request.created" | "connection.request.accepted",
  requestId: string,
): Promise<ConnectionOutboxDeliveryState> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
    return "unavailable"
  }
  const key = `connection-domain:${eventType}:${requestId}`
  const result = await supabaseRpc("gh_outbox_status", { p_idempotency_key: key }, { timeoutMs: 5_000 })
  if (!result.ok) return "unavailable"
  const data = result.data && typeof result.data === "object" ? result.data as Record<string, unknown> : null
  if (!data || data.ok !== true || data.found !== true) return "unavailable"
  const status = String(data.status || "")
  if (status === "published") return "processed"
  if (status === "pending" || status === "processing") return "queued"
  if (status === "dead" && String(data.lastErrorCode || "") === "RELATIONSHIP_BLOCKED") return "suppressed"
  if (status === "dead") return "needs_recovery"
  return "unavailable"
}
