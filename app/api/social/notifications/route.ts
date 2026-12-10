/**
 * Social activity notifications — recipient is always session user.
 * Clients cannot create notifications or read other users' inboxes.
 */
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkRateLimit } from "@/lib/server/economy/rate-limit"
import {
  listSocialNotifications,
  markSocialNotificationsRead,
  socialUnreadCount,
} from "@/lib/server/social/notifications"

import { readBoundedJson } from "@/lib/server/http/read-bounded-json"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) {
    return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: { "Cache-Control": "no-store, private" } })
  }

  const readLimit = checkRateLimit(`social-notifications-read:${auth.userId}`, 90, 60_000)
  if (!readLimit.ok) return NextResponse.json({ ok: false, error: "RATE_LIMITED" }, { status: 429, headers: { "Cache-Control": "no-store, private", "Retry-After": String(readLimit.retryAfterSec) } })

  const url = new URL(request.url)
  // Ignore client userId
  void url.searchParams.get("userId")

  if (url.searchParams.get("countOnly") === "1") {
    const result = await socialUnreadCount(auth.userId)
    if (!result.ok || !result.data) {
      return NextResponse.json(
        { ok: false, durable: false, error: result.error || "NOTIFICATIONS_UNAVAILABLE" },
        { status: 503, headers: { "Cache-Control": "no-store, private" } }
      )
    }
    const count = Number(result.data.unreadCount)
    if (!Number.isFinite(count) || count < 0) {
      return NextResponse.json(
        { ok: false, durable: false, error: "NOTIFICATIONS_UNAVAILABLE" },
        { status: 503, headers: { "Cache-Control": "no-store, private" } }
      )
    }
    return NextResponse.json(
      { ok: true, durable: true, unreadCount: Math.floor(count) },
      { headers: { "Cache-Control": "no-store, private" } }
    )
  }

  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") || 40) || 40))
  const beforeCreatedAt = url.searchParams.get("beforeCreatedAt")
  const beforeId = url.searchParams.get("beforeId")
  if ((beforeCreatedAt && !beforeId) || (!beforeCreatedAt && beforeId)
    || (beforeCreatedAt && (!Number.isFinite(Date.parse(beforeCreatedAt)) || Date.parse(beforeCreatedAt) > Date.now() + 5 * 60_000 || !/^[A-Za-z0-9_-]{1,180}$/.test(beforeId || "")))) {
    return NextResponse.json({ ok: false, error: "INVALID_CURSOR" }, { status: 400, headers: { "Cache-Control": "no-store, private" } })
  }
  const unreadOnly = url.searchParams.get("unreadOnly") === "1"

  const result = await listSocialNotifications(auth.userId, {
    limit: limit + 1,
    beforeCreatedAt,
    beforeId,
    unreadOnly,
  })
  if (!result.ok || !result.data || !Array.isArray(result.data.notifications)) {
    return NextResponse.json(
      { ok: false, durable: false, error: result.error || "NOTIFICATIONS_UNAVAILABLE" },
      { status: 503, headers: { "Cache-Control": "no-store, private" } }
    )
  }

  const rows = result.data.notifications
  return NextResponse.json(
    { ok: true, durable: true, notifications: rows.slice(0, limit), hasMore: rows.length > limit },
    { headers: { "Cache-Control": "no-store, private" } }
  )
}

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) {
    return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: { "Cache-Control": "no-store, private" } })
  }

  const rl = checkRateLimit(`notifications:${auth.userId}`, 60, 60_000)
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, error: "RATE_LIMITED", retryAfterSec: rl.retryAfterSec },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    )
  }

  const parsedBody = await readBoundedJson(request, 16 * 1024)
  if (!parsedBody.ok) return NextResponse.json({ ok: false, error: parsedBody.error }, { status: parsedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400 })
  const rawBody = parsedBody.value
  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return NextResponse.json({ ok: false, error: "INVALID_ACTION" }, { status: 400, headers: { "Cache-Control": "no-store, private" } })
  }
  const body = rawBody as { action?: unknown; ids?: unknown; markAll?: unknown }
  const ids = Array.isArray(body.ids) && body.ids.length <= 100 && body.ids.every((id) => typeof id === "string" && id.length > 0 && id.length <= 180)
    ? body.ids as string[] : undefined
  if (body.ids !== undefined && !ids) return NextResponse.json({ ok: false, error: "INVALID_NOTIFICATION_IDS" }, { status: 400, headers: { "Cache-Control": "no-store, private" } })
  if (body.markAll !== undefined && typeof body.markAll !== "boolean") return NextResponse.json({ ok: false, error: "INVALID_ACTION" }, { status: 400, headers: { "Cache-Control": "no-store, private" } })

  // No client create path — only mark read
  if (body.action === "mark_read" || body.action === "mark_all_read" || body.markAll === true || ids) {
    const result = await markSocialNotificationsRead(auth.userId, {
      all: body.markAll === true || body.action === "mark_all_read",
      ids,
    })
    if (!result.ok) {
      const status = result.error === "DB_UNAVAILABLE" ? 503 : 400
      return NextResponse.json(
        { ok: false, durable: false, updated: 0, error: result.error || "MARK_READ_FAILED" },
        { status }
      )
    }
    return NextResponse.json({
      ok: true,
      durable: true,
      updated: result.data?.updated ?? 0,
    })
  }

  return NextResponse.json(
    {
      ok: false,
      error: "FORBIDDEN",
      message: "Clients cannot create social notifications.",
    },
    { status: 403 }
  )
}
