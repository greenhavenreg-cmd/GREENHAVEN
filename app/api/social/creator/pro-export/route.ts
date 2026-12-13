import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { listCreatorPosts } from "@/lib/server/creator/store"
import { hasPremiumServiceEntitlement } from "@/lib/server/membership/premium-entitlement"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const HEADERS = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization", "X-Content-Type-Options": "nosniff" }
const safeText = (value: unknown, max: number) => typeof value === "string" ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, max) : ""
const count = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : 0
const csvCell = (value: string) => {
  // Prefix formula-leading values, including values preceded by whitespace/control chars.
  const guarded = /^[\s\u0000-\u001f]*[=+\-@]/.test(value) ? `'${value}` : value
  return `"${guarded.replace(/"/g, '""')}"`
}

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS })
  const rate = await checkDurableRateLimit(`creator-pro-export:${auth.userId}`, 3, 60 * 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS })
  if (!await hasPremiumServiceEntitlement(auth.userId, "creator_content_export")) return NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: HEADERS })

  const posts = await listCreatorPosts(auth.userId, 100)
  if (!posts.ok) return NextResponse.json({ ok: false, error: "CREATOR_DATA_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const rows = posts.posts.map((raw) => {
    const p = raw && typeof raw === "object" ? raw as Record<string, unknown> : {}
    return {
      post_id: safeText(p.id, 80),
      content: safeText(p.content, 10000),
      visibility: safeText(p.visibility, 40),
      community: safeText(p.community_name, 120),
      created_at: safeText(p.created_at, 40),
      updated_at: safeText(p.updated_at, 40),
      likes: count(p.like_count),
      comments: count(p.comment_count),
      shares: count(p.share_count),
    }
  }).filter((row) => row.post_id)

  const url = new URL(request.url)
  if (url.searchParams.get("format") === "json") {
    return NextResponse.json({ ok: true, exportedAt: new Date().toISOString(), count: rows.length, limit: 100, data: rows, privacy: { includesOnlyOwnPosts: true, includesPrivateMessages: false, includesViewerIdentities: false, includesWalletData: false } }, { headers: HEADERS })
  }
  const columns = ["post_id", "content", "visibility", "community", "created_at", "updated_at", "likes", "comments", "shares"] as const
  const csv = [columns.join(","), ...rows.map((row) => columns.map((key) => csvCell(String(row[key] ?? ""))).join(","))].join("\r\n") + "\r\n"
  return new Response(csv, { status: 200, headers: { ...HEADERS, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename=greenhaven-creator-content-${new Date().toISOString().slice(0,10)}.csv` } })
}
