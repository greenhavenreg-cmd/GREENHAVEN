import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { jsonErr, jsonOk } from "@/lib/server/economy/http"
import { listGhcNotificationsChecked } from "@/lib/server/economy/notifications"
import { checkRateLimit } from "@/lib/server/economy/rate-limit"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return jsonErr("AUTH_REQUIRED", "Authentication required", 401)

  const readLimit = checkRateLimit(`economy-notifications-read:${auth.userId}`, 90, 60_000)
  if (!readLimit.ok) return NextResponse.json({ ok: false, error: "RATE_LIMITED" }, { status: 429, headers: { "Cache-Control": "private, no-store", "Retry-After": String(readLimit.retryAfterSec) } })
  const url = new URL(request.url)
  // Ignore client-supplied userId — always use authenticated identity
  const _ignored = url.searchParams.get("userId")
  void _ignored

  const rawLimit = Number(url.searchParams.get("limit") || "50")
  const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, Math.floor(rawLimit))) : 50
  const unreadOnly = url.searchParams.get("unreadOnly") === "1"
  const beforeCreatedAt = url.searchParams.get("beforeCreatedAt")
  const beforeId = url.searchParams.get("beforeId")
  if ((beforeCreatedAt && !beforeId) || (!beforeCreatedAt && beforeId) || (beforeCreatedAt && (!Number.isFinite(Date.parse(beforeCreatedAt)) || !/^[A-Za-z0-9_-]{1,180}$/.test(beforeId || "")))) {
    return NextResponse.json({ ok: false, error: "INVALID_CURSOR" }, { status: 400, headers: { "Cache-Control": "private, no-store" } })
  }

  const items = await listGhcNotificationsChecked(auth.userId, { limit: Math.min(100, limit + 1), unreadOnly, beforeCreatedAt, beforeId })
  // An unreadable store is an outage, not an empty inbox.
  if (items === null) return jsonErr("NOTIFICATIONS_UNAVAILABLE", "Notifications are temporarily unavailable", 503)

  return jsonOk({ items: items.slice(0, limit), hasMore: items.length > limit, userId: auth.userId }, 200, { headers: { "Cache-Control": "private, no-store" } })
}
