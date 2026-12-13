import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { authorizeResearchProject } from "@/lib/server/research/access"
import { hasPremiumServiceEntitlement } from "@/lib/server/membership/premium-entitlement"
import { getServiceSupabaseConfig, supabaseRest } from "@/lib/server/supabase/rest-client"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const HEADERS = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization", "X-Content-Type-Options": "nosniff" }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{12}$/i
const PAGE_SIZE = 500
const MAX_ROWS = 20_000
const MIN_CELL = 5

type Question = { id: string; label: string; type: string; options?: unknown[] }
type ResponseRow = { answers: Record<string, unknown>; submitted_at: string }
const clean = (value: unknown, max: number) => typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, max) : ""
const csvCell = (value: string) => {
  const guarded = /^[\s\u0000-\u001f]*[=+\-@]/.test(value) ? `'${value}` : value
  return `"${guarded.replace(/"/g, '""')}"`
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS })
  const rate = await checkDurableRateLimit(`research-advanced-report:${auth.userId}`, 8, 60 * 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS })
  const { id } = await context.params
  if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "NOT_FOUND" }, { status: 404, headers: HEADERS })
  if (!getServiceSupabaseConfig()) return NextResponse.json({ ok: false, error: "RESEARCH_STORAGE_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const access = await authorizeResearchProject(id, auth.userId, "analytics.read")
  if (!access.ok) return NextResponse.json({ ok: false, error: access.reason === "unavailable" ? "RESEARCH_STORAGE_UNAVAILABLE" : "NOT_FOUND" }, { status: access.reason === "unavailable" ? 503 : 404, headers: HEADERS })
  if (!await hasPremiumServiceEntitlement(auth.userId, "research_report_export")) return NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: HEADERS })

  const project = await supabaseRest<Array<{ form_schema?: { questions?: Question[] } }>>(`gh_research_projects?id=eq.${encodeURIComponent(id)}&select=form_schema&limit=1`)
  if (!project.ok || !project.data?.[0]) return NextResponse.json({ ok: false, error: "RESEARCH_PROJECT_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const questions = (Array.isArray(project.data[0].form_schema?.questions) ? project.data[0].form_schema!.questions! : [])
    .filter((q) => q && typeof q.id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(q.id) && ["single_choice", "dropdown"].includes(q.type) && Array.isArray(q.options))
    .slice(0, 4)
    .map((q) => ({ id: q.id, label: clean(q.label, 120) || "Untitled question", options: (q.options || []).filter((v): v is string => typeof v === "string").map((v) => clean(v, 120)).filter(Boolean).slice(0, 30) }))
    .filter((q) => q.options.length >= 2)
  if (questions.length < 2) return NextResponse.json({ ok: false, error: "INSUFFICIENT_CATEGORICAL_QUESTIONS", message: "At least two single-choice or dropdown questions with options are required." }, { status: 422, headers: HEADERS })

  const asOf = new Date().toISOString()
  const responses: ResponseRow[] = []
  let total: number | null = null
  for (let offset = 0; offset < MAX_ROWS; offset += PAGE_SIZE) {
    const query = new URLSearchParams({ project_id: `eq.${id}`, submitted_at: `lte.${asOf}`, select: "answers,submitted_at", order: "submitted_at.asc" })
    const page = await supabaseRest<ResponseRow[]>(`gh_research_responses?${query.toString()}`, { headers: { Range: `${offset}-${offset + PAGE_SIZE - 1}`, "Range-Unit": "items", Prefer: "count=exact" }, timeoutMs: 20_000, maxResponseBytes: 10 * 1024 * 1024 })
    if (!page.ok || !Array.isArray(page.data)) return NextResponse.json({ ok: false, error: "RESEARCH_ANALYTICS_UNAVAILABLE" }, { status: 503, headers: HEADERS })
    if (offset === 0) { const match = (page.headers.get("content-range") || "").match(/\/(\d+)$/); total = match ? Number(match[1]) : null }
    responses.push(...page.data)
    if (page.data.length < PAGE_SIZE) break
  }

  const output: string[][] = [["question_a", "option_a", "question_b", "option_b", "respondents"]]
  for (let a = 0; a < questions.length; a++) {
    for (let b = a + 1; b < questions.length; b++) {
      const qa = questions[a], qb = questions[b]
      const allowedA = new Set(qa.options), allowedB = new Set(qb.options)
      const counts = new Map<string, number>()
      for (const row of responses) {
        const va = row.answers?.[qa.id], vb = row.answers?.[qb.id]
        if (typeof va !== "string" || typeof vb !== "string" || !allowedA.has(va) || !allowedB.has(vb)) continue
        const key = `${va}\u0000${vb}`
        counts.set(key, (counts.get(key) || 0) + 1)
      }
      for (const [key, count] of counts) {
        if (count < MIN_CELL) continue
        const [va, vb] = key.split("\u0000")
        output.push([qa.label, va, qb.label, vb, String(count)])
      }
    }
  }
  if (output.length === 1) output.push(["No cross-tab cell met the minimum disclosure threshold", "", "", "", ""])
  const csv = output.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n"
  const coverage = total === null ? "unknown" : responses.length >= MAX_ROWS && total > responses.length ? "bounded-20000" : responses.length === total ? "complete" : "bounded-sample"
  // Persist a metadata-only audit entry. Never store answers, CSV cells, or respondent identifiers.
  const audit = await supabaseRest("gh_research_audit_events", {
    method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ project_id: id, actor_user_id: auth.userId, action: "report.exported", target_type: "research_report", target_id: null, details: { reportType: "advanced_cross_tab_csv", coverage, asOf, responseRows: responses.length, minimumCell: MIN_CELL, questionCount: questions.length } }),
  })
  if (!audit.ok) return NextResponse.json({ ok: false, error: "REPORT_AUDIT_UNAVAILABLE", message: "The report was not released because its audit record could not be saved. Please retry." }, { status: 503, headers: HEADERS })
  return new Response(csv, { status: 200, headers: { ...HEADERS, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename=greenhaven-research-cross-tabs-${id.slice(0, 8)}.csv`, "X-Report-Coverage": coverage, "X-Report-As-Of": asOf, "X-Report-Minimum-Cell": String(MIN_CELL), "X-Report-Rows": String(responses.length) } })
}
