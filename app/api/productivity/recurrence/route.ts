import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { getServiceSupabaseConfig, supabaseRest } from "@/lib/server/supabase/rest-client"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { hasPremiumServiceEntitlement } from "@/lib/server/membership/premium-entitlement"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const H = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization", "X-Content-Type-Options": "nosniff" }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const clean = (v: unknown, n: number) => typeof v === "string" ? v.trim().slice(0, n) : ""
const validDate = (v: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const d = new Date(`${v}T00:00:00Z`)
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v
}
async function gate(req: Request, write = true) {
  const auth = await resolveAuthenticatedUser(req.headers)
  if (!auth) return { error: NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: H }) }
  const rate = await checkDurableRateLimit(`productivity-recurrence-${write ? "write" : "read"}:${auth.userId}`, write ? 12 : 40, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return { error: NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: H }) }
  if (!await hasPremiumServiceEntitlement(auth.userId, "productivity_workspace")) return { error: NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: H }) }
  if (!getServiceSupabaseConfig()) return { error: NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: H }) }
  return { userId: auth.userId }
}
export async function GET(req: Request) {
  const g = await gate(req, false); if ("error" in g) return g.error
  const rows = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_recurrence_rules?owner_id=eq.${g.userId}&select=id,source_task_id,project_id,frequency,interval_count,weekdays,day_of_month,starts_on,ends_on,next_occurrence_on,active,created_at&order=created_at.desc&limit=100`)
  if (!rows.ok) return NextResponse.json({ ok: false, error: "RECURRENCE_UNAVAILABLE" }, { status: 503, headers: H })
  return NextResponse.json({ ok: true, rules: rows.data ?? [] }, { headers: H })
}
export async function POST(req: Request) {
  const g = await gate(req); if ("error" in g) return g.error
  const parsed = await readBoundedJson(req, 4096)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: H })
  const body = parsed.value
  const action = clean(body.action, 16)
  if (action === "generate") {
    const ruleId = clean(body.ruleId, 40), limit = Math.max(1, Math.min(30, Number(body.limit) || 10))
    if (!UUID.test(ruleId)) return NextResponse.json({ ok: false, error: "INVALID_RULE_ID" }, { status: 400, headers: H })
    const generated = await supabaseRest<number>("rpc/gh_productivity_generate_occurrences", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ p_owner_id: g.userId, p_rule_id: ruleId, p_limit: limit }) })
    if (!generated.ok) return NextResponse.json({ ok: false, error: "OCCURRENCE_GENERATION_FAILED" }, { status: 409, headers: H })
    return NextResponse.json({ ok: true, generated: Number(generated.data) || 0 }, { headers: H })
  }
  const taskId = clean(body.taskId, 40)
  if (action !== "create" || !UUID.test(taskId)) return NextResponse.json({ ok: false, error: "INVALID_RECURRENCE" }, { status: 400, headers: H })
  const frequency = clean(body.frequency, 12)
  const interval = body.interval == null ? 1 : Number(body.interval)
  const startsOn = clean(body.startsOn, 10), endsOn = clean(body.endsOn, 10)
  const weekdays = Array.isArray(body.weekdays) ? Array.from(new Set(body.weekdays.filter((x: unknown) => Number.isInteger(x) && Number(x) >= 0 && Number(x) <= 6) as number[])).slice(0, 7) : []
  const dayOfMonth = body.dayOfMonth == null ? null : Number(body.dayOfMonth)
  const startMs = validDate(startsOn) ? Date.parse(`${startsOn}T00:00:00Z`) : NaN
  const todayMs = Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`)
  if (!(["daily", "weekly", "monthly"] as string[]).includes(frequency) || !Number.isInteger(interval) || interval < 1 || interval > 30 || !Number.isFinite(startMs) || startMs < todayMs || startMs > Date.now() + 730 * 86_400_000 || (endsOn && (!validDate(endsOn) || endsOn < startsOn)) || (frequency === "weekly" && weekdays.length === 0) || (frequency !== "weekly" && weekdays.length > 0) || (dayOfMonth !== null && (frequency !== "monthly" || !Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31))) {
    return NextResponse.json({ ok: false, error: "INVALID_RECURRENCE_RULE" }, { status: 400, headers: H })
  }
  const task = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_tasks?id=eq.${taskId}&owner_id=eq.${g.userId}&select=id,project_id&limit=1`)
  if (!task.ok || !task.data?.[0]) return NextResponse.json({ ok: false, error: "SOURCE_TASK_NOT_FOUND" }, { status: 404, headers: H })
  const id = crypto.randomUUID(), now = new Date().toISOString()
  const saved = await supabaseRest<Array<Record<string, unknown>>>("gh_productivity_recurrence_rules?select=id,source_task_id,frequency,interval_count,weekdays,starts_on,ends_on,next_occurrence_on,active", {
    method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify({ id, owner_id: g.userId, project_id: task.data[0].project_id, source_task_id: taskId, frequency, interval_count: interval, weekdays, day_of_month: dayOfMonth, starts_on: startsOn, ends_on: endsOn || null, next_occurrence_on: startsOn, active: true, created_at: now, updated_at: now }),
  })
  if (!saved.ok || !saved.data?.[0]) return NextResponse.json({ ok: false, error: "RECURRENCE_SAVE_FAILED" }, { status: 503, headers: H })
  const linked = await supabaseRest(`gh_productivity_tasks?id=eq.${taskId}&owner_id=eq.${g.userId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recurrence_rule_id: id, updated_at: now }) })
  if (!linked.ok) {
    await supabaseRest(`gh_productivity_recurrence_rules?id=eq.${id}&owner_id=eq.${g.userId}`, { method: "DELETE", headers: { Prefer: "return=minimal" } })
    return NextResponse.json({ ok: false, error: "RECURRENCE_SOURCE_LINK_FAILED" }, { status: 503, headers: H })
  }
  return NextResponse.json({ ok: true, rule: saved.data[0] }, { status: 201, headers: H })
}
export async function PATCH(req: Request) {
  const g = await gate(req); if ("error" in g) return g.error
  const parsed = await readBoundedJson(req, 2048)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: H })
  const id = clean(parsed.value.id, 40)
  if (!UUID.test(id) || typeof parsed.value.active !== "boolean") return NextResponse.json({ ok: false, error: "INVALID_UPDATE" }, { status: 400, headers: H })
  const saved = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_recurrence_rules?id=eq.${id}&owner_id=eq.${g.userId}&select=id,active`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ active: parsed.value.active, updated_at: new Date().toISOString() }) })
  if (!saved.ok || !saved.data?.[0]) return NextResponse.json({ ok: false, error: "RULE_NOT_FOUND_OR_CONFLICT" }, { status: 409, headers: H })
  return NextResponse.json({ ok: true, rule: saved.data[0] }, { headers: H })
}
