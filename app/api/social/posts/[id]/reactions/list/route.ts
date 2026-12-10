/**
 * GET /api/social/posts/[id]/reactions/list?reaction=like
 * Roster of users who reacted (authenticated).
 */
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkRateLimit } from "@/lib/server/economy/rate-limit"
import { socialDbConfigured, socialRpc } from "@/lib/server/social/rpc"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(
  request: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) {
    return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401 })
  }
  const rl = checkRateLimit(`react-list:${auth.userId}`, 40, 60_000)
  if (!rl.ok) {
    return NextResponse.json({ ok: false, error: "RATE_LIMITED" }, { status: 429 })
  }
  const { id } = await ctx.params
  const postId = String(id || "").trim()
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(postId)) {
    return NextResponse.json({ ok: false, error: "INVALID_ID" }, { status: 400 })
  }
  const url = new URL(request.url)
  // Omitted filter means likes for backward compatibility; an explicit empty
  // filter means every reaction type (used by the aggregate reaction roster).
  const reactionParam = url.searchParams.get("reaction")
  const reaction = reactionParam === null ? "like" : reactionParam.trim()
  const limit = Math.min(50, Math.max(1, Math.trunc(Number(url.searchParams.get("limit") || 50) || 50)))
  const offset = Math.min(100000, Math.max(0, Math.trunc(Number(url.searchParams.get("offset") || 0) || 0)))

  if (!socialDbConfigured()) {
    return NextResponse.json({ ok: true, durable: false, users: [], postId })
  }

  const result = await socialRpc("gh_list_post_reactions", {
    p_actor_id: auth.userId,
    p_post_id: postId,
    p_reaction: reaction,
    p_limit: limit + 1,
    p_offset: offset,
  })
  const data = (result.data || {}) as {
    ok?: boolean
    error?: string
    users?: unknown[]
  }
  if (!result.ok || data.ok === false) {
    const code = String(data.error || result.error || "LIST_FAILED")
    const status = code === "NOT_FOUND" ? 404 : code === "FORBIDDEN" ? 403 : 503
    return NextResponse.json({ ok: false, error: code, durable: false }, { status })
  }
  return NextResponse.json({
    ok: true,
    durable: true,
    postId,
    reaction,
    users: Array.isArray(data.users) ? data.users.slice(0, limit) : [],
    hasMore: offset < 100000 && Array.isArray(data.users) && data.users.length > limit,
    nextOffset: Math.min(100000, offset + limit),
  })
}
