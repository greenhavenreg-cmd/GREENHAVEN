/** Aggregate-only platform and community membership history. */
import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { supabaseRpc, supabaseRest } from "@/lib/server/supabase/rest-client"
import { isMainnetDeployment } from "@/lib/server/economy/pi-only-commerce"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "private, no-store, max-age=0", Pragma: "no-cache" }
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers })

type MembershipStatsFallback =
  | { ok: true; communityId: string | null; total: number; today: number; last7Days: number; last30Days: number; last3Months: number; last6Months: number; last12Months: number; selectedRange: number | null; firstJoinedAt: string | null; lastJoinedAt: string | null }
  | { ok: false; error: "NOT_FOUND" | "UNAVAILABLE" }

async function countMembershipRows(table: string, dateColumn: "created_at" | "joined_at", communityId: string | null, from?: string | null, to?: string | null): Promise<number | null> {
  const params = new URLSearchParams({ select: "gh_user_id" })
  if (communityId) {
    params.set("community_id", `eq.${communityId}`)
    params.set("status", "eq.active")
  }
  const filters: string[] = []
  if (from) filters.push(`${dateColumn}.gte.${from}`)
  if (to) filters.push(`${dateColumn}.lte.${to}`)
  if (filters.length) params.set("and", `(${filters.join(",")})`)
  const result = await supabaseRest<unknown>(`${table}?${params.toString()}`, {
    method: "HEAD",
    headers: { Prefer: "count=exact", Range: "0-0" },
    timeoutMs: 8_000,
  })
  if (!result.ok) return null
  const range = result.headers.get("content-range") || ""
  const total = Number(range.slice(range.lastIndexOf("/") + 1))
  return Number.isSafeInteger(total) && total >= 0 ? total : null
}

async function membershipEdge(table: string, dateColumn: "created_at" | "joined_at", communityId: string | null, direction: "asc" | "desc"): Promise<string | null | undefined> {
  const params = new URLSearchParams({ select: dateColumn, order: `${dateColumn}.${direction}`, limit: "1" })
  if (communityId) {
    params.set("community_id", `eq.${communityId}`)
    params.set("status", "eq.active")
  }
  const result = await supabaseRest<Array<Record<string, unknown>>>(`${table}?${params.toString()}`, { method: "GET", timeoutMs: 8_000 })
  if (!result.ok || !Array.isArray(result.data)) return undefined
  const value = result.data[0]?.[dateColumn]
  return typeof value === "string" ? value : null
}

function subtractUtcMonths(now: Date, months: number): string {
  const value = new Date(now)
  const day = value.getUTCDate()
  value.setUTCDate(1)
  value.setUTCMonth(value.getUTCMonth() - months)
  const lastDay = new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + 1, 0)).getUTCDate()
  value.setUTCDate(Math.min(day, lastDay))
  return value.toISOString()
}

async function getMainnetMembershipStatistics(communityId: string | null, from: Date | null, to: Date | null): Promise<MembershipStatsFallback> {
  const table = communityId ? "gh_community_members" : "gh_user_profiles"
  const dateColumn = communityId ? "joined_at" : "created_at"
  if (communityId) {
    const params = new URLSearchParams({ select: "id", id: `eq.${communityId}`, deleted_at: "is.null", limit: "1" })
    const community = await supabaseRest<Array<Record<string, unknown>>>(`gh_communities?${params.toString()}`, { method: "GET", timeoutMs: 8_000 })
    if (!community.ok || !Array.isArray(community.data)) return { ok: false, error: "UNAVAILABLE" }
    if (!community.data.length) return { ok: false, error: "NOT_FOUND" }
  }
  const now = new Date()
  const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString()
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString()
  const [total, today, last7Days, last30Days, last3Months, last6Months, last12Months, selectedRange, firstJoinedAt, lastJoinedAt] = await Promise.all([
    countMembershipRows(table, dateColumn, communityId),
    countMembershipRows(table, dateColumn, communityId, todayStart),
    countMembershipRows(table, dateColumn, communityId, daysAgo(7)),
    countMembershipRows(table, dateColumn, communityId, daysAgo(30)),
    countMembershipRows(table, dateColumn, communityId, subtractUtcMonths(now, 3)),
    countMembershipRows(table, dateColumn, communityId, subtractUtcMonths(now, 6)),
    countMembershipRows(table, dateColumn, communityId, subtractUtcMonths(now, 12)),
    from || to ? countMembershipRows(table, dateColumn, communityId, from?.toISOString() ?? null, to?.toISOString() ?? null) : Promise.resolve(null),
    membershipEdge(table, dateColumn, communityId, "asc"),
    membershipEdge(table, dateColumn, communityId, "desc"),
  ])
  const counts = [total, today, last7Days, last30Days, last3Months, last6Months, last12Months]
  if (counts.some(value => value === null) || firstJoinedAt === undefined || lastJoinedAt === undefined || ((from || to) && selectedRange === null)) {
    return { ok: false, error: "UNAVAILABLE" }
  }
  return {
    ok: true,
    communityId,
    total: total as number,
    today: today as number,
    last7Days: last7Days as number,
    last30Days: last30Days as number,
    last3Months: last3Months as number,
    last6Months: last6Months as number,
    last12Months: last12Months as number,
    selectedRange,
    firstJoinedAt,
    lastJoinedAt,
  }
}

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return reply({ ok: false, error: "AUTH_REQUIRED" }, 401)
  const rate = await checkDurableRateLimit(`membership-statistics:${auth.userId}`, 60, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return reply({ ok: false, error: durableRateLimitCode(rate), retryAfterSec: rate.retryAfterSec }, durableRateLimitStatus(rate))
  const url = new URL(request.url)
  const communityId = (url.searchParams.get("communityId") || "").trim() || null
  if (communityId && (communityId.length > 160 || !/^[A-Za-z0-9._:-]+$/.test(communityId))) return reply({ ok: false, error: "INVALID_COMMUNITY_ID" }, 400)
  const fromRaw = url.searchParams.get("from")
  const toRaw = url.searchParams.get("to")
  const from = fromRaw ? new Date(fromRaw) : null
  const to = toRaw ? new Date(toRaw) : null
  if ((fromRaw && Number.isNaN(from!.getTime())) || (toRaw && Number.isNaN(to!.getTime())) || (from && to && from >= to)) return reply({ ok: false, error: "INVALID_DATE_RANGE" }, 400)
  if (isMainnetDeployment()) {
    const fallback = await getMainnetMembershipStatistics(communityId, from, to)
    if (!fallback.ok) return reply({ ok: false, error: fallback.error === "NOT_FOUND" ? "COMMUNITY_NOT_FOUND" : "STATISTICS_UNAVAILABLE" }, fallback.error === "NOT_FOUND" ? 404 : 503)
    return reply(fallback)
  }
  const result = await supabaseRpc<Record<string, unknown>>("gh_membership_statistics", {
    p_community_id: communityId, p_from: from?.toISOString() ?? null, p_to: to?.toISOString() ?? null,
  }, { timeoutMs: 8_000 })
  if (!result.ok || !result.data || typeof result.data !== "object") return reply({ ok: false, error: "STATISTICS_UNAVAILABLE" }, 503)
  const data = result.data
  if (data.ok !== true) return reply({ ok: false, error: data.error === "NOT_FOUND" ? "COMMUNITY_NOT_FOUND" : "STATISTICS_UNAVAILABLE" }, data.error === "NOT_FOUND" ? 404 : 503)
  return reply(data)
}
