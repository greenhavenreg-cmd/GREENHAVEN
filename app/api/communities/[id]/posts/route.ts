import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { socialDbConfigured, socialRest, socialRpc } from "@/lib/server/social/rpc"
import { nonDurableReadResponse } from "@/lib/server/production-guard"
import { hydratePublicProfileIdentity } from "@/lib/server/identity/public-profile-hydration"
import { sanitizeCommunityId } from "@/lib/server/community/community-integrity"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function parseLimit(value: string | null): number | null {
  if (value == null) return 40
  if (!/^\d{1,3}$/.test(value)) return null
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed >= 1 && parsed <= 99 ? parsed : null
}

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" } })

  const rate = await checkDurableRateLimit(`community-posts:${auth.userId}`, 90, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate), retryAfterSec: rate.retryAfterSec }, { status: durableRateLimitStatus(rate), headers: { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization", "Retry-After": String(rate.retryAfterSec) } })

  const { id } = await ctx.params
  const communityId = sanitizeCommunityId(id)
  if (!communityId || !/^[a-zA-Z0-9_-]{1,160}$/.test(communityId)) {
    return NextResponse.json({ ok: false, error: "INVALID_COMMUNITY_ID" }, { status: 400, headers: { "Cache-Control": "no-store, private" } })
  }
  if (!socialDbConfigured()) {
    const nd = nonDurableReadResponse("Community posts", { posts: [] })
    return NextResponse.json(nd.body, { status: nd.status, headers: { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" } })
  }

  const url = new URL(request.url)
  const beforeMsRaw = url.searchParams.get("before")
  const beforeIdRaw = url.searchParams.get("beforeId")
  const beforeMs = beforeMsRaw == null ? null : Number(beforeMsRaw)
  if ((beforeMsRaw == null) !== (beforeIdRaw == null) || (beforeMs != null && (!Number.isSafeInteger(beforeMs) || beforeMs < 0)) || (beforeIdRaw != null && !/^[a-zA-Z0-9_-]{1,180}$/.test(beforeIdRaw))) {
    return NextResponse.json({ ok: false, error: "INVALID_CURSOR" }, { status: 400, headers: { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" } })
  }

  const limit = parseLimit(url.searchParams.get("limit"))
  if (limit == null) return NextResponse.json({ ok: false, error: "INVALID_LIMIT" }, { status: 400, headers: { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" } })

  // Fetch one look-ahead row so the API can expose a trustworthy keyset cursor.
  // The database function caps at 100, therefore the public page limit is 99
  // so every successful page can include a reliable look-ahead row.
  const queryLimit = limit + 1
  const result = await socialRpc("gh_community_post_list", {
    p_community_id: communityId,
    p_viewer_id: auth.userId,
    p_limit: queryLimit,
    p_before_ms: beforeMs,
    p_before_id: beforeIdRaw,
  })
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: "COMMUNITY_POSTS_UNAVAILABLE", durable: false }, { status: 503, headers: { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" } })
  }

  const payload = result.data as { ok?: boolean; error?: string; posts?: unknown[] } | null
  if (payload?.ok === false) {
    const forbidden = payload.error === "FORBIDDEN"
    return NextResponse.json({ ok: false, error: forbidden ? "FORBIDDEN" : String(payload.error || "COMMUNITY_POSTS_UNAVAILABLE") }, { status: forbidden ? 403 : 503, headers: { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" } })
  }
  const rows = Array.isArray(payload?.posts) ? payload.posts : []
  const hasMore = rows.length > limit
  const pageRows = hasMore ? rows.slice(0, limit) : rows
  const identityPosts = await hydratePublicProfileIdentity(pageRows.filter((row): row is Record<string, unknown> => Boolean(row && typeof row === "object")))
  const postIds = identityPosts.map((row) => String(row.id || "").trim()).filter((id) => /^[a-zA-Z0-9_-]{1,128}$/.test(id))
  const viewCountsByPost = new Map<string, { view_count?: number; qualified_view_count?: number }>()
  const uniqueViewerCountsByPost = new Map<string, number>()
  if (postIds.length) {
    const idFilter = `in.(${postIds.map((id) => `"${id}"`).join(",")})`
    const viewsQuery = new URLSearchParams({ id: idFilter, select: "id,view_count,qualified_view_count", limit: String(postIds.length) })
    try {
      const [viewsResult, uniqueViewerResult] = await Promise.all([
        socialRest<Array<{ id?: string; view_count?: number; qualified_view_count?: number }>>(`gh_posts?${viewsQuery.toString()}`),
        socialRpc("gh_post_unique_viewer_counts", { p_post_ids: postIds }),
      ])
      if (viewsResult.ok && Array.isArray(viewsResult.data)) {
        for (const row of viewsResult.data) {
          const id = String(row.id || "")
          if (postIds.includes(id)) viewCountsByPost.set(id, row)
        }
      }
      const uniquePayload = uniqueViewerResult.data as { ok?: boolean; counts?: Array<{ postId?: string; uniqueViewerCount?: number }> } | null
      if (uniqueViewerResult.ok && uniquePayload?.ok !== false && Array.isArray(uniquePayload?.counts)) {
        for (const row of uniquePayload.counts) {
          const id = String(row.postId || "")
          if (postIds.includes(id)) uniqueViewerCountsByPost.set(id, Math.max(0, Number(row.uniqueViewerCount) || 0))
        }
      }
    } catch {
      // View totals are optional presentation data; never fail the community feed.
    }
  }
  const posts = identityPosts.map((post) => {
    const counts = viewCountsByPost.get(String(post.id || ""))
    const views = Number(post.viewCount ?? post.view_count ?? counts?.view_count ?? 0) || 0
    const qualifiedViews = Number(post.qualifiedViewCount ?? post.qualified_view_count ?? counts?.qualified_view_count ?? 0) || 0
    const uniqueViewerCount = uniqueViewerCountsByPost.get(String(post.id || "")) ?? (post.uniqueViewerCount == null ? undefined : Math.max(0, Number(post.uniqueViewerCount) || 0))
    return { ...post, viewCount: views, qualifiedViewCount: qualifiedViews, uniqueViewerCount, engagement: {
      ...((post.engagement && typeof post.engagement === "object") ? post.engagement as Record<string, unknown> : {}),
      views,
    } }
  })
  const last = posts[posts.length - 1] as Record<string, unknown> | undefined
  const before = Number(last?.createdAt)
  const beforeId = String(last?.id || "")
  const nextCursor = hasMore && Number.isSafeInteger(before) && before >= 0 && /^[a-zA-Z0-9_-]{1,180}$/.test(beforeId)
    ? { before, beforeId }
    : null
  return NextResponse.json({ ok: true, durable: true, posts, nextCursor }, { headers: { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" } })
}
