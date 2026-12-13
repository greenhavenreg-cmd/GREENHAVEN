import { NextResponse } from "next/server"
import { timingSafeEqual } from "node:crypto"
import { notificationPushRpc } from "@/lib/server/notifications/push-architecture"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const noStore = { "Cache-Control": "private, no-store" }

function authorized(header: string | null, secret: string): boolean {
  const token = (header || "").replace(/^Bearer\s+/i, "")
  const a = Buffer.from(token)
  const b = Buffer.from(secret)
  return secret.length >= 32 && a.length === b.length && a.length > 0 && timingSafeEqual(a, b)
}

/** Secret-protected aggregate metrics. No endpoint, user, or payload data is returned. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET || ""
  if (!authorized(request.headers.get("authorization"), secret)) {
    return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401, headers: noStore })
  }
  const result = await notificationPushRpc("gh_notification_push_outbox_status", {})
  if (!result.ok) return NextResponse.json({ ok: false, error: "PUSH_STATUS_UNAVAILABLE" }, { status: 503, headers: noStore })
  return NextResponse.json({ ok: true, durable: true, metrics: result.data }, { headers: noStore })
}
