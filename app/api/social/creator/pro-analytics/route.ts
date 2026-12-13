import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { listCreatorPosts } from "@/lib/server/creator/store"
import { hasPremiumServiceEntitlement } from "@/lib/server/membership/premium-entitlement"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const HEADERS = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization" }
const number = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0
export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS })
  const rate = await checkDurableRateLimit(`creator-pro-analytics:${auth.userId}`, 30, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS })
  if (!await hasPremiumServiceEntitlement(auth.userId, "creator_analytics")) return NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: HEADERS })
  const posts = await listCreatorPosts(auth.userId, 100)
  if (!posts.ok) return NextResponse.json({ ok: false, error: "CREATOR_DATA_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const now = Date.now(), currentStart = now - 30 * 86400_000, previousStart = now - 60 * 86400_000
  let currentViews = 0, previousViews = 0, currentEngagement = 0, previousEngagement = 0
  const ranked = posts.posts.map((raw) => {
    const p = raw && typeof raw === "object" ? raw as Record<string, unknown> : {}
    const views = number(p.qualified_view_count ?? p.view_count)
    const engagement = number(p.like_count) + number(p.comment_count) + number(p.share_count)
    const created = typeof p.created_at === "string" ? Date.parse(p.created_at) : NaN
    if (Number.isFinite(created) && created >= currentStart) { currentViews += views; currentEngagement += engagement }
    else if (Number.isFinite(created) && created >= previousStart) { previousViews += views; previousEngagement += engagement }
    return { id: typeof p.id === "string" ? p.id : "", title: typeof p.content === "string" ? p.content.slice(0, 120) : "Media post", views, engagement, createdAt: typeof p.created_at === "string" ? p.created_at : null }
  }).filter((p) => p.id).sort((a,b) => b.views-a.views).slice(0,5)
  const ratePct = (engagement: number, views: number) => views > 0 ? Number((engagement / views * 100).toFixed(2)) : null
  return NextResponse.json({ ok: true, generatedAt: new Date().toISOString(), windowDays: 30, cohortBasis: "post_created_at", postCount: posts.posts.length, current: { qualifiedViews: currentViews, engagements: currentEngagement, engagementRatePercent: ratePct(currentEngagement,currentViews) }, previous: { qualifiedViews: previousViews, engagements: previousEngagement, engagementRatePercent: ratePct(previousEngagement,previousViews) }, topPosts: ranked, privacy: { viewerIdentitiesIncluded: false, privateMessagesIncluded: false } }, { headers: HEADERS })
}
