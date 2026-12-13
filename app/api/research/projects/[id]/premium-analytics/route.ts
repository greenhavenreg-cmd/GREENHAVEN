import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { authorizeResearchProject } from "@/lib/server/research/access"
import { hasPremiumServiceEntitlement } from "@/lib/server/membership/premium-entitlement"
import { supabaseRest } from "@/lib/server/supabase/rest-client"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const HEADERS = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization" }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{12}$/i
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS })
  const rate = await checkDurableRateLimit(`research-premium-analytics:${auth.userId}`, 20, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS })
  const { id } = await context.params
  if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "NOT_FOUND" }, { status: 404, headers: HEADERS })
  const access = await authorizeResearchProject(id, auth.userId, "analytics.read")
  if (!access.ok) return NextResponse.json({ ok: false, error: access.reason === "unavailable" ? "RESEARCH_STORAGE_UNAVAILABLE" : "NOT_FOUND" }, { status: access.reason === "unavailable" ? 503 : 404, headers: HEADERS })
  if (!await hasPremiumServiceEntitlement(auth.userId, "research_report_export")) return NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: HEADERS })
  const asOf = new Date().toISOString()
  const rows: Array<{ submitted_at: string; review_status: string }> = []
  let total: number | null = null
  const pageSize = 500, maxRows = 20000
  for (let offset = 0; offset < maxRows; offset += pageSize) {
    const query = new URLSearchParams({ project_id: `eq.${id}`, submitted_at: `lte.${asOf}`, select: "submitted_at,review_status", order: "submitted_at.asc" })
    const page = await supabaseRest<Array<{ submitted_at: string; review_status: string }>>(`gh_research_responses?${query.toString()}`, { headers: { Range: `${offset}-${offset + pageSize - 1}`, "Range-Unit": "items", Prefer: "count=exact" }, timeoutMs: 20000, maxResponseBytes: 2 * 1024 * 1024 })
    if (!page.ok || !Array.isArray(page.data)) return NextResponse.json({ ok: false, error: "RESEARCH_ANALYTICS_UNAVAILABLE" }, { status: 503, headers: HEADERS })
    if (offset === 0) { const match = (page.headers.get("content-range") || "").match(/\/(\d+)$/); total = match ? Number(match[1]) : null }
    rows.push(...page.data)
    if (page.data.length < pageSize) break
  }
  const buckets = new Map<string, { received: number; verified: number; flagged: number; rejected: number; pending: number }>()
  for (const row of rows) {
    const date = typeof row.submitted_at === "string" ? new Date(row.submitted_at) : null
    if (!date || !Number.isFinite(date.getTime())) continue
    const week = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - ((date.getUTCDay()+6)%7))).toISOString().slice(0,10)
    const b = buckets.get(week) || { received: 0, verified: 0, flagged: 0, rejected: 0, pending: 0 }
    b.received++
    if (row.review_status === "verified") b.verified++
    else if (row.review_status === "flagged") b.flagged++
    else if (row.review_status === "rejected") b.rejected++
    else b.pending++
    buckets.set(week,b)
  }
  const visible = [...buckets.entries()].filter(([,b]) => b.received >= 5).sort(([a],[b])=>a.localeCompare(b))
  const safeCount = (value: number) => value >= 5 ? String(value) : "suppressed"
  const lines = ["week_start,received,verified,flagged,rejected,pending", ...visible.map(([week,b])=>[week,b.received,safeCount(b.verified),safeCount(b.flagged),safeCount(b.rejected),safeCount(b.pending)].join(","))]
  const csv = lines.join("\r\n") + "\r\n"
  return new Response(csv, { status: 200, headers: { ...HEADERS, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename=greenhaven-research-weekly-${id.slice(0,8)}.csv`, "X-Report-Coverage": total === null ? "unknown" : rows.length >= 20000 && total > rows.length ? "bounded-20000" : rows.length === total ? "complete" : "bounded-sample" } })
}
