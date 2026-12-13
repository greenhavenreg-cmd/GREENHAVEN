/**
 * GET /api/social/search?q=&category=&limit=
 * Server-authoritative discovery. No ranking scores, no economy mutation.
 * Categories: all | people | posts | videos | creators
 */
import { NextResponse } from "next/server"
import { createHmac, timingSafeEqual } from "node:crypto"
import { readGhcServerEnv } from "@/lib/server/economy/env"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { socialDbConfigured, socialRpc } from "@/lib/server/social/rpc"
import { hydratePublicProfileIdentity } from "@/lib/server/identity/public-profile-hydration"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const CATEGORIES = new Set(["all", "people", "posts", "videos", "creators"])
type CursorPoint = { at: string; id: string }
type SearchCursor = { v: 1; actor: string; q: string; category: string; points: Partial<Record<"people" | "posts" | "videos" | "creators", CursorPoint>> }
function cursorSignature(payload: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(payload).digest()
}
function decodeCursor(raw: string | null, actor: string, q: string, category: string, secret: string): SearchCursor | null {
  if (!raw) return { v: 1, actor, q, category, points: {} }
  if (raw.length > 4096) return null
  try {
    const [payload, signature, extra] = raw.split(".")
    if (!payload || !signature || extra || !secret) return null
    const expected = cursorSignature(payload, secret)
    const supplied = Buffer.from(signature, "base64url")
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null
    const value = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SearchCursor
    if (value?.v !== 1 || value.actor !== actor || value.q !== q || value.category !== category || !value.points || typeof value.points !== "object") return null
    for (const point of Object.values(value.points)) {
      if (!point || typeof point.at !== "string" || !Number.isFinite(Date.parse(point.at)) || typeof point.id !== "string" || point.id.length > 180) return null
    }
    return value
  } catch { return null }
}
function encodeCursor(value: SearchCursor, secret: string): string {
  const payload = Buffer.from(JSON.stringify(value)).toString("base64url")
  return `${payload}.${cursorSignature(payload, secret).toString("base64url")}`
}
function pageRows<T extends Record<string, unknown>>(rows: unknown[], limit: number, cursor: SearchCursor, key: "people" | "posts" | "videos" | "creators") {
  const valid = rows.filter((row): row is T => Boolean(row && typeof row === "object" && !Array.isArray(row)))
  const hasMore = valid.length > limit
  const page = valid.slice(0, limit)
  const last = page[page.length - 1]
  if (last && typeof last._cursorAt === "string" && typeof last._cursorId === "string") cursor.points[key] = { at: last._cursorAt, id: last._cursorId }
  return { rows: page.map(({ _cursorAt: _at, _cursorId: _id, ...row }) => row), hasMore }
}

export async function GET(request: Request) {
  const noStore = { "Cache-Control": "private, no-store" }
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) {
    return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: noStore })
  }
  const rl = await checkDurableRateLimit(`search:${auth.userId}`, 60, 60_000, { onUnavailable: "deny" })
  if (!rl.ok) {
    return NextResponse.json({ ok: false, error: durableRateLimitCode(rl), retryAfterSec: rl.retryAfterSec }, { status: durableRateLimitStatus(rl), headers: { ...noStore, "Retry-After": String(rl.retryAfterSec) } })
  }

  const url = new URL(request.url)
  const q = String(url.searchParams.get("q") || "").trim().slice(0, 80)
  const categoryRaw = String(url.searchParams.get("category") || "all").toLowerCase()
  const category = CATEGORIES.has(categoryRaw) ? categoryRaw : "all"
  const limit = Math.min(40, Math.max(1, Number(url.searchParams.get("limit") || 20) || 20))

  // Ignore client ranking / scores / userId overrides
  void url.searchParams.get("userId")
  void url.searchParams.get("rank")
  void url.searchParams.get("score")

  if (q.length < 2) {
    return NextResponse.json({
      ok: true,
      durable: socialDbConfigured(),
      query: q,
      category,
      people: [],
      posts: [],
      videos: [],
      creators: [],
      ranking: "none",
    }, { headers: noStore })
  }

  if (!socialDbConfigured()) {
    return NextResponse.json({ ok: false, durable: false, error: "SOCIAL_DB_UNAVAILABLE" }, { status: 503, headers: noStore })
  }

  const actor = auth.userId
  const env = readGhcServerEnv()
  const cursorSecret = env.supabaseServiceRoleKey || ""
  const cursor = decodeCursor(url.searchParams.get("cursor"), actor, q, category, cursorSecret)
  if (!cursor) return NextResponse.json({ ok: false, error: "INVALID_SEARCH_CURSOR" }, { status: 400, headers: noStore })
  const empty = { people: [] as unknown[], posts: [] as unknown[], videos: [] as unknown[], creators: [] as unknown[] }

  const wantPeople = category === "all" || category === "people"
  const wantPosts = category === "all" || category === "posts"
  const wantVideos = category === "all" || category === "videos"
  const wantCreators = category === "all" || category === "creators"

  const [peopleRes, postsRes, videosRes, creatorsRes] = await Promise.all([
    wantPeople
      ? socialRpc("gh_search_people_v2", { p_actor_id: actor, p_query: q, p_limit: limit, p_before_at: cursor.points.people?.at || null, p_before_id: cursor.points.people?.id || null })
      : Promise.resolve({ ok: true, data: { people: [] } }),
    wantPosts
      ? socialRpc("gh_search_posts_v2", { p_actor_id: actor, p_query: q, p_limit: limit, p_video_only: false, p_before_at: cursor.points.posts?.at || null, p_before_id: cursor.points.posts?.id || null })
      : Promise.resolve({ ok: true, data: { posts: [] } }),
    wantVideos
      ? socialRpc("gh_search_posts_v2", { p_actor_id: actor, p_query: q, p_limit: limit, p_video_only: true, p_before_at: cursor.points.videos?.at || null, p_before_id: cursor.points.videos?.id || null })
      : Promise.resolve({ ok: true, data: { posts: [] } }),
    wantCreators
      ? socialRpc("gh_search_creators_v2", { p_actor_id: actor, p_query: q, p_limit: limit, p_before_at: cursor.points.creators?.at || null, p_before_id: cursor.points.creators?.id || null })
      : Promise.resolve({ ok: true, data: { creators: [] } }),
  ])

  const hasArrayResult = (result: { ok: boolean; data: unknown }, key: string) =>
    result.ok && Boolean(result.data) && typeof result.data === "object" && !Array.isArray(result.data) &&
    Array.isArray((result.data as Record<string, unknown>)[key])
  const sourceFailed =
    (wantPeople && !hasArrayResult(peopleRes, "people")) ||
    (wantPosts && !hasArrayResult(postsRes, "posts")) ||
    (wantVideos && !hasArrayResult(videosRes, "posts")) ||
    (wantCreators && !hasArrayResult(creatorsRes, "creators"))
  if (sourceFailed) {
    return NextResponse.json({ ok: false, durable: false, error: "SEARCH_SOURCE_UNAVAILABLE" }, { status: 503, headers: noStore })
  }

  const peoplePage = pageRows((wantPeople && peopleRes.ok && peopleRes.data ? (peopleRes.data as { people?: unknown[] }).people || [] : empty.people) as Record<string, unknown>[], limit, cursor, "people")
  const postsPage = pageRows((wantPosts && postsRes.ok && postsRes.data ? (postsRes.data as { posts?: unknown[] }).posts || [] : empty.posts) as Record<string, unknown>[], limit, cursor, "posts")
  const videosPage = pageRows((wantVideos && videosRes.ok && videosRes.data ? (videosRes.data as { posts?: unknown[] }).posts || [] : empty.videos) as Record<string, unknown>[], limit, cursor, "videos")
  const creatorsPage = pageRows((wantCreators && creatorsRes.ok && creatorsRes.data ? (creatorsRes.data as { creators?: unknown[] }).creators || [] : empty.creators) as Record<string, unknown>[], limit, cursor, "creators")
  const people = peoplePage.rows, posts = postsPage.rows, videos = videosPage.rows, creators = creatorsPage.rows
  const hasMore = peoplePage.hasMore || postsPage.hasMore || videosPage.hasMore || creatorsPage.hasMore
  const nextCursor = hasMore ? encodeCursor(cursor, cursorSecret) : null

  // Search and feed now share the same canonical public identity source.
  // Hydration only updates public display-name/photo aliases; it never changes ranking,
  // access checks, authorship, or economy data.
  const [hydratedPeople, hydratedPosts, hydratedVideos, hydratedCreators] = await Promise.all([
    hydratePublicProfileIdentity(Array.isArray(people) ? people.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object")) : []),
    hydratePublicProfileIdentity(Array.isArray(posts) ? posts.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object")) : []),
    hydratePublicProfileIdentity(Array.isArray(videos) ? videos.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object")) : []),
    hydratePublicProfileIdentity(Array.isArray(creators) ? creators.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object")) : []),
  ])

  return NextResponse.json({
    ok: true,
    durable: true,
    query: q,
    category,
    people: hydratedPeople,
    posts: hydratedPosts,
    videos: hydratedVideos,
    creators: hydratedCreators,
    ranking: "chronological",
    hasMore,
    nextCursor,
  }, { headers: noStore })
}
