import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { readGhcServerEnv } from "@/lib/server/economy/env"

import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { checkRateLimit } from "@/lib/server/economy/rate-limit"
import { isSafeInternalNotificationPath } from "@/lib/notification-targets"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const MAX_LIMIT = 50
const MARK_ALL_PAGE_SIZE = 500
const MARK_ALL_MAX = 10_000

type Announcement = {
  id: string
  title: string
  body: string
  severity: "info" | "success" | "warning" | "critical"
  action_path: string | null
  published_at: string
  expires_at: string | null
}

function dbConfig() {
  const env = readGhcServerEnv()
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) return null
  return {
    base: env.supabaseUrl.replace(/\/$/, "") + "/rest/v1",
    key: env.supabaseServiceRoleKey,
  }
}

async function dbRequest(path: string, init: RequestInit = {}) {
  const db = dbConfig()
  if (!db) throw new Error("DB_UNAVAILABLE")
  const response = await fetch(`${db.base}/${path}`, {
    ...init,
    headers: {
      apikey: db.key,
      Authorization: `Bearer ${db.key}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    cache: "no-store",
  signal: init.signal ?? AbortSignal.timeout(15_000), })
  const raw = await response.text()
  const data = raw ? JSON.parse(raw) : null
  if (!response.ok) throw new Error(`DB_HTTP_${response.status}`)
  return data
}

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: { "Cache-Control": "private, no-store" } })
  const readLimit = checkRateLimit(`system-announcements-read:${auth.userId}`, 60, 60_000)
  if (!readLimit.ok) return NextResponse.json({ ok: false, error: "RATE_LIMITED" }, { status: 429, headers: { "Cache-Control": "private, no-store", "Retry-After": String(readLimit.retryAfterSec) } })

  try {
    const url = new URL(request.url)
    const limit = Math.min(MAX_LIMIT, Math.max(1, Number(url.searchParams.get("limit") || 25) || 25))
    const beforePublishedAt = url.searchParams.get("beforePublishedAt")
    const beforeId = url.searchParams.get("beforeId")
    if ((beforePublishedAt && !beforeId) || (!beforePublishedAt && beforeId)
      || (beforePublishedAt && (!Number.isFinite(Date.parse(beforePublishedAt)) || Date.parse(beforePublishedAt) > Date.now() + 5 * 60_000 || !/^[a-zA-Z0-9._:-]{1,120}$/.test(beforeId || "")))) {
      return NextResponse.json({ ok: false, error: "INVALID_CURSOR" }, { status: 400, headers: { "Cache-Control": "private, no-store" } })
    }
    const now = new Date().toISOString()
    const cursorCondition = beforePublishedAt && beforeId
      ? `,or(published_at.lt.${encodeURIComponent(beforePublishedAt)},and(published_at.eq.${encodeURIComponent(beforePublishedAt)},id.lt.${encodeURIComponent(beforeId)}))`
      : ""
    const rows = await dbRequest(
      `gh_system_announcements?select=id,title,body,severity,action_path,published_at,expires_at&published_at=lte.${encodeURIComponent(now)}&and=(or(expires_at.is.null,expires_at.gt.${encodeURIComponent(now)})${cursorCondition})&order=published_at.desc,id.desc&limit=${limit + 1}`
    ) as Announcement[]
    const pageRows = Array.isArray(rows) ? rows.slice(0, limit) : []

    const ids = pageRows.map((row) => row.id).filter(Boolean)
    let readIds = new Set<string>()
    if (ids.length) {
      const readRows = await dbRequest(
        `gh_system_announcement_reads?select=announcement_id&gh_user_id=eq.${encodeURIComponent(auth.userId)}&announcement_id=in.(${ids.map((id) => encodeURIComponent(id)).join(",")})`
      ) as Array<{ announcement_id: string }>
      readIds = new Set(Array.isArray(readRows) ? readRows.map((row) => row.announcement_id) : [])
    }

    const announcements = pageRows.map((row) => ({
      id: row.id,
      title: row.title,
      body: row.body,
      severity: row.severity,
      actionPath: row.action_path,
      publishedAt: Date.parse(row.published_at) || 0,
      cursorPublishedAt: row.published_at,
      expiresAt: row.expires_at ? Date.parse(row.expires_at) || null : null,
      read: readIds.has(row.id),
    }))
    return NextResponse.json({ ok: true, durable: true, announcements, hasMore: Array.isArray(rows) && rows.length > limit, unreadCount: announcements.filter((row) => !row.read).length }, { headers: { "Cache-Control": "private, no-store" } })
  } catch (error) {
    const message = error instanceof Error ? error.message : "ANNOUNCEMENTS_UNAVAILABLE"
    return NextResponse.json({ ok: false, durable: false, announcements: [], error: message }, { status: 503, headers: { "Cache-Control": "private, no-store" } })
  }
}

export async function POST(request: Request) {
  // Publishing requires a separate high-entropy server secret. Ordinary app sessions
  // can only mark their own announcement as read; they cannot broadcast notices.
  const suppliedAdminKey = request.headers.get("x-greenhaven-announcement-key")
  const configuredAdminKey = process.env.GREENHAVEN_ANNOUNCEMENT_ADMIN_KEY
  if (configuredAdminKey && suppliedAdminKey && suppliedAdminKey === configuredAdminKey) {
    const parsedBody = await readBoundedJson(request, 12 * 1024)
    if (!parsedBody.ok) return NextResponse.json({ ok: false, error: parsedBody.error }, { status: parsedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400 })
    const body = parsedBody.value as Partial<Announcement> & { created_by?: string }
    if (typeof body.id !== "string" || !/^[a-zA-Z0-9._:-]{1,120}$/.test(body.id) ||
        typeof body.title !== "string" || typeof body.body !== "string") {
      return NextResponse.json({ ok: false, error: "INVALID_ANNOUNCEMENT" }, { status: 400 })
    }
    const title = body.title.trim()
    const content = body.body.trim()
    if (!title || title.length > 160 || !content || content.length > 4000) {
      return NextResponse.json({ ok: false, error: "INVALID_ANNOUNCEMENT" }, { status: 400 })
    }
    const severity: Announcement["severity"] = ["info", "success", "warning", "critical"].includes(String(body.severity)) ? body.severity as Announcement["severity"] : "info"
    const actionPath = body.action_path ?? null
    if (actionPath !== null && !isSafeInternalNotificationPath(actionPath)) {
      return NextResponse.json({ ok: false, error: "INVALID_ACTION_PATH" }, { status: 400 })
    }
    try {
      await dbRequest("gh_system_announcements?on_conflict=id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({
          id: body.id, title, body: content, severity, action_path: actionPath,
          published_at: body.published_at || new Date().toISOString(),
          expires_at: body.expires_at || null, created_by: "operator", updated_at: new Date().toISOString(),
        }),
      })
      return NextResponse.json({ ok: true, durable: true, id: body.id }, { status: 201 })
    } catch (error) {
      return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "PUBLISH_FAILED" }, { status: 503 })
    }
  }

  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: { "Cache-Control": "private, no-store" } })
  const writeLimit = checkRateLimit(`system-announcements-read-write:${auth.userId}`, 30, 60_000)
  if (!writeLimit.ok) return NextResponse.json({ ok: false, error: "RATE_LIMITED" }, { status: 429, headers: { "Cache-Control": "private, no-store", "Retry-After": String(writeLimit.retryAfterSec) } })
  const parsedBody = await readBoundedJson(request, 64 * 1024)
  if (!parsedBody.ok) return NextResponse.json({ ok: false, error: parsedBody.error }, { status: parsedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400 })
  const rawBody = parsedBody.value
  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) return NextResponse.json({ ok: false, error: "INVALID_ACTION" }, { status: 400, headers: { "Cache-Control": "private, no-store" } })
  const body = rawBody as { action?: unknown; ids?: unknown; id?: unknown; markAll?: unknown }
  if (body.markAll !== undefined && typeof body.markAll !== "boolean") return NextResponse.json({ ok: false, error: "INVALID_ACTION" }, { status: 400, headers: { "Cache-Control": "private, no-store" } })
  let ids = Array.isArray(body.ids) && body.ids.length <= MAX_LIMIT && body.ids.every((id) => typeof id === "string" && /^[a-zA-Z0-9._:-]{1,120}$/.test(id)) ? body.ids as string[] :
    body.ids !== undefined ? [] : typeof body.id === "string" ? [body.id] : []
  if (body.ids !== undefined && !ids.length) return NextResponse.json({ ok: false, error: "INVALID_IDS" }, { status: 400, headers: { "Cache-Control": "private, no-store" } })
  if (body.markAll === true || body.action === "mark_all_read") {
    try {
      const now = new Date().toISOString()
      const activeIds: string[] = []
      for (let offset = 0; offset < MARK_ALL_MAX; offset += MARK_ALL_PAGE_SIZE) {
        const page = await dbRequest(
          `gh_system_announcements?select=id&published_at=lte.${encodeURIComponent(now)}&or=(expires_at.is.null,expires_at.gt.${encodeURIComponent(now)})&order=id.asc&limit=${MARK_ALL_PAGE_SIZE}`,
          { headers: { Range: `${offset}-${offset + MARK_ALL_PAGE_SIZE - 1}` } },
        ) as Array<{ id: string }>
        const pageIds = Array.isArray(page) ? page.map((row) => row.id).filter(Boolean) : []
        activeIds.push(...pageIds)
        if (pageIds.length < MARK_ALL_PAGE_SIZE) break
      }
      if (activeIds.length === MARK_ALL_MAX) {
        return NextResponse.json({ ok: false, durable: false, error: "ANNOUNCEMENT_MARK_ALL_LIMIT" }, { status: 503, headers: { "Cache-Control": "private, no-store" } })
      }
      ids = activeIds
    } catch (error) {
      return NextResponse.json({ ok: false, durable: false, error: error instanceof Error ? error.message : "ANNOUNCEMENTS_UNAVAILABLE" }, { status: 503 })
    }
  }
  if (!ids.length) return NextResponse.json({ ok: true, durable: true, updated: 0 })
  if (ids.some((id) => !/^[a-zA-Z0-9._:-]{1,120}$/.test(id))) {
    return NextResponse.json({ ok: false, error: "INVALID_IDS" }, { status: 400 })
  }
  try {
    const readAt = new Date().toISOString()
    for (let offset = 0; offset < ids.length; offset += MARK_ALL_PAGE_SIZE) {
      const payload = ids.slice(offset, offset + MARK_ALL_PAGE_SIZE).map((announcement_id) => ({ announcement_id, gh_user_id: auth.userId, read_at: readAt }))
      await dbRequest("gh_system_announcement_reads?on_conflict=announcement_id,gh_user_id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify(payload),
      })
    }
    return NextResponse.json({ ok: true, durable: true, updated: ids.length }, { headers: { "Cache-Control": "private, no-store" } })
  } catch (error) {
    return NextResponse.json({ ok: false, durable: false, error: error instanceof Error ? error.message : "MARK_READ_FAILED" }, { status: 503 })
  }
}
