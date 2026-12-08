import { createHash } from "node:crypto"
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { socialDbConfigured, socialRpc } from "@/lib/server/social/rpc"
import { getServerProfile } from "@/lib/server/identity/profile-store"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const HEADERS = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization", "X-Content-Type-Options": "nosniff" }
const SAFE_HTTPS = /^https:\/\//i

function validTime(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 64) return null
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return null
  const delta = date.getTime() - Date.now()
  if (delta < 5 * 60_000 || delta > 90 * 24 * 60 * 60_000) return null
  return date.toISOString()
}

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS })
  const rate = await checkDurableRateLimit(`creator-schedule-list:${auth.userId}`, 30, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS })
  if (!socialDbConfigured()) return NextResponse.json({ ok: false, error: "SCHEDULER_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const result = await socialRpc("gh_creator_list_scheduled_posts", { p_owner_id: auth.userId, p_limit: 50 })
  if (!result.ok || !Array.isArray(result.data)) return NextResponse.json({ ok: false, error: "SCHEDULES_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const schedules = result.data.map((raw) => {
    const row = raw && typeof raw === "object" ? raw as Record<string, unknown> : {}
    return { id: String(row.id || ""), postId: String(row.post_id || ""), scheduledFor: row.scheduled_for, status: row.status, createdAt: row.created_at, publishedAt: row.published_at, lastErrorCode: row.last_error_code || null, payload: { content: typeof (row.payload as Record<string, unknown> | undefined)?.content === "string" ? String((row.payload as Record<string, unknown>).content).slice(0, 240) : "" } }
  }).filter((row) => row.id)
  return NextResponse.json({ ok: true, durable: true, schedules }, { headers: HEADERS })
}

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS })
  const rate = await checkDurableRateLimit(`creator-schedule-create:${auth.userId}`, 10, 60 * 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS })
  if (!socialDbConfigured()) return NextResponse.json({ ok: false, error: "SCHEDULER_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const parsed = await readBoundedJson(request, 96 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers: HEADERS })
  const body = parsed.value
  const content = typeof body.content === "string" ? body.content.trim() : ""
  const scheduledFor = validTime(body.scheduledFor)
  const visibility = ["public", "followers", "mutuals", "private"].includes(String(body.visibility)) ? String(body.visibility) : "public"
  if (!scheduledFor) return NextResponse.json({ ok: false, error: "SCHEDULE_TIME_OUT_OF_RANGE", message: "Choose a time at least five minutes from now and within 90 days." }, { status: 400, headers: HEADERS })
  if (content.length > 5000) return NextResponse.json({ ok: false, error: "CONTENT_TOO_LONG" }, { status: 400, headers: HEADERS })
  const images = Array.isArray(body.images) ? body.images : []
  if (images.length > 10 || images.some((item) => typeof item !== "string" || !SAFE_HTTPS.test(item) || item.length > 2000)) return NextResponse.json({ ok: false, error: "INVALID_MEDIA", message: "Scheduled posts currently accept up to 10 HTTPS image URLs." }, { status: 400, headers: HEADERS })
  const video = body.video == null || body.video === "" ? null : String(body.video)
  if (video && (!SAFE_HTTPS.test(video) || video.length > 2000)) return NextResponse.json({ ok: false, error: "INVALID_MEDIA" }, { status: 400, headers: HEADERS })
  if (!content && images.length === 0 && !video) return NextResponse.json({ ok: false, error: "EMPTY_POST" }, { status: 400, headers: HEADERS })
  const idempotencyKey = typeof body.idempotencyKey === "string" && /^[A-Za-z0-9:_-]{16,160}$/.test(body.idempotencyKey) ? body.idempotencyKey : ""
  if (!idempotencyKey) return NextResponse.json({ ok: false, error: "IDEMPOTENCY_KEY_REQUIRED" }, { status: 400, headers: HEADERS })
  const stableId = createHash("sha256").update(`${auth.userId}:${idempotencyKey}`).digest("hex").slice(0, 48)
  const postId = `post_${stableId}`
  const scheduleId = `sched_${stableId}`
  const profile = await getServerProfile(auth.userId).catch(() => null)
  const contentType = video && images.length === 0 ? "short_video" : content.length <= 280 && images.length === 0 && !video ? "status" : "standard"
  const payload = {
    id: postId, authorId: auth.userId,
    authorName: String(profile?.displayName || profile?.username || auth.username || "Member").slice(0, 120),
    authorPhoto: String(profile?.photos?.[0] || "").slice(0, 2000),
    content, images: images.slice(0, 10), video, pdf: null, pdfName: null,
    visibility, listingId: null, listingKind: null, communityId: null, communityName: null,
    contentType, createdAt: 0,
  }
  const result = await socialRpc("gh_creator_schedule_post", { p_owner_id: auth.userId, p_schedule_id: scheduleId, p_idempotency_key: idempotencyKey, p_payload: payload, p_scheduled_for: scheduledFor })
  if (!result.ok) return NextResponse.json({ ok: false, error: "SCHEDULE_WRITE_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const data = result.data as Record<string, unknown>
  if (data?.ok !== true) return NextResponse.json({ ok: false, error: String(data?.error || "SCHEDULE_REJECTED") }, { status: 409, headers: HEADERS })
  return NextResponse.json({ ok: true, durable: true, schedule: { id: data.id, postId: data.postId, scheduledFor: data.scheduledFor, status: data.status }, duplicate: data.duplicate === true }, { status: 201, headers: HEADERS })
}

export async function DELETE(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS })
  const rate = await checkDurableRateLimit(`creator-schedule-cancel:${auth.userId}`, 20, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS })
  if (!socialDbConfigured()) return NextResponse.json({ ok: false, error: "SCHEDULER_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const id = new URL(request.url).searchParams.get("id") || ""
  if (!/^sched_[A-Za-z0-9_-]{6,80}$/.test(id)) return NextResponse.json({ ok: false, error: "INVALID_SCHEDULE_ID" }, { status: 400, headers: HEADERS })
  const result = await socialRpc("gh_creator_cancel_scheduled_post", { p_owner_id: auth.userId, p_schedule_id: id })
  if (!result.ok) return NextResponse.json({ ok: false, error: "CANCEL_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const data = result.data as Record<string, unknown>
  return NextResponse.json(data?.ok === true ? { ok: true, status: data.status } : { ok: false, error: String(data?.error || "CANCEL_REJECTED") }, { status: data?.ok === true ? 200 : 409, headers: HEADERS })
}
