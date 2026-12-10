import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { getServiceSupabaseConfig, supabaseRest } from "@/lib/server/supabase/rest-client"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { hasPremiumServiceEntitlement } from "@/lib/server/membership/premium-entitlement"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const HEADERS = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization", "X-Content-Type-Options": "nosniff" }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const STATUSES = ["planned", "in_progress", "at_risk", "done"] as const
const clean = (value: unknown, max: number) => typeof value === "string" ? value.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max) : ""
async function gate(request: Request, write: boolean) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return { response: NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS }) }
  const rate = await checkDurableRateLimit(`productivity-milestone-${write ? "write" : "read"}:${auth.userId}`, write ? 24 : 60, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return { response: NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS }) }
  if (!await hasPremiumServiceEntitlement(auth.userId, "productivity_workspace")) return { response: NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: HEADERS }) }
  if (!getServiceSupabaseConfig()) return { response: NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: HEADERS }) }
  return { auth }
}
async function ownedProject(projectId: string, ownerId: string) {
  const result = await supabaseRest<Array<{ id: string; name: string }>>(`gh_productivity_projects?id=eq.${encodeURIComponent(projectId)}&owner_id=eq.${encodeURIComponent(ownerId)}&select=id,name&limit=1`)
  return result.ok ? result.data?.[0] ?? null : null
}
export async function GET(request: Request) {
  const gateResult = await gate(request, false); if ("response" in gateResult) return gateResult.response
  const projectId = new URL(request.url).searchParams.get("projectId") || ""
  if (!UUID.test(projectId)) return NextResponse.json({ ok: false, error: "INVALID_PROJECT_ID" }, { status: 400, headers: HEADERS })
  let ownerId = gateResult.auth.userId
  if (!await ownedProject(projectId, gateResult.auth.userId)) {
    const member = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_project_members?project_id=eq.${encodeURIComponent(projectId)}&member_user_id=eq.${encodeURIComponent(gateResult.auth.userId)}&status=eq.active&select=owner_id&limit=1`)
    if (!member.ok || !member.data?.[0]) return NextResponse.json({ ok: false, error: "PROJECT_NOT_FOUND" }, { status: 404, headers: HEADERS })
    ownerId = String(member.data[0].owner_id)
  }
  const rows = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_milestones?owner_id=eq.${encodeURIComponent(ownerId)}&project_id=eq.${encodeURIComponent(projectId)}&select=id,project_id,title,description,status,due_at,completed_at,created_at,updated_at&order=due_at.asc.nullslast&limit=200`, { maxResponseBytes: 256 * 1024 })
  if (!rows.ok || !Array.isArray(rows.data)) return NextResponse.json({ ok: false, error: "MILESTONES_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true, milestones: rows.data }, { headers: HEADERS })
}
export async function POST(request: Request) {
  const gateResult = await gate(request, true); if ("response" in gateResult) return gateResult.response
  const parsed = await readBoundedJson(request, 4096)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: HEADERS })
  const body = parsed.value, projectId = clean(body.projectId, 40), title = clean(body.title, 140), description = clean(body.description, 1200)
  const due = body.dueAt ? new Date(String(body.dueAt)) : null
  if (!UUID.test(projectId) || title.length < 2 || (body.dueAt && (!due || !Number.isFinite(due.getTime()) || due.getTime() > Date.now() + 1095 * 86400_000))) return NextResponse.json({ ok: false, error: "INVALID_MILESTONE" }, { status: 400, headers: HEADERS })
  if (!await ownedProject(projectId, gateResult.auth.userId)) return NextResponse.json({ ok: false, error: "PROJECT_NOT_FOUND" }, { status: 404, headers: HEADERS })
  const now = new Date().toISOString(), id = crypto.randomUUID()
  const saved = await supabaseRest<Array<Record<string, unknown>>>("gh_productivity_milestones?select=id,project_id,title,description,status,due_at,completed_at,created_at,updated_at", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ id, owner_id: gateResult.auth.userId, project_id: projectId, title, description, status: "planned", due_at: due?.toISOString() ?? null, completed_at: null, created_at: now, updated_at: now }) })
  if (!saved.ok || !saved.data?.[0]) return NextResponse.json({ ok: false, error: "MILESTONE_SAVE_FAILED" }, { status: 503, headers: HEADERS })
  await supabaseRest("gh_productivity_activity", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ id: crypto.randomUUID(), owner_id: gateResult.auth.userId, project_id: projectId, actor_user_id: gateResult.auth.userId, event_type: "milestone_updated", subject_id: id, summary: `Milestone created: ${title}`, created_at: now }) })
  return NextResponse.json({ ok: true, milestone: saved.data[0] }, { status: 201, headers: HEADERS })
}
export async function PATCH(request: Request) {
  const gateResult = await gate(request, true); if ("response" in gateResult) return gateResult.response
  const parsed = await readBoundedJson(request, 4096)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: HEADERS })
  const body = parsed.value, id = clean(body.id, 40), patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "INVALID_MILESTONE_ID" }, { status: 400, headers: HEADERS })
  if (body.title !== undefined) { const title = clean(body.title, 140); if (title.length < 2) return NextResponse.json({ ok: false, error: "INVALID_TITLE" }, { status: 400, headers: HEADERS }); patch.title = title }
  if (body.description !== undefined) patch.description = clean(body.description, 1200)
  if (body.status !== undefined) { if (!STATUSES.includes(body.status as typeof STATUSES[number])) return NextResponse.json({ ok: false, error: "INVALID_STATUS" }, { status: 400, headers: HEADERS }); patch.status = body.status; patch.completed_at = body.status === "done" ? new Date().toISOString() : null }
  if (body.dueAt !== undefined) { const due = body.dueAt ? new Date(String(body.dueAt)) : null; if (body.dueAt && (!due || !Number.isFinite(due.getTime()) || due.getTime() > Date.now() + 1095 * 86400_000)) return NextResponse.json({ ok: false, error: "INVALID_DUE_DATE" }, { status: 400, headers: HEADERS }); patch.due_at = due?.toISOString() ?? null }
  const saved = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_milestones?id=eq.${encodeURIComponent(id)}&owner_id=eq.${encodeURIComponent(gateResult.auth.userId)}&select=id,project_id,title,description,status,due_at,completed_at,updated_at`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify(patch) })
  if (!saved.ok) return NextResponse.json({ ok: false, error: "MILESTONE_UPDATE_FAILED" }, { status: 503, headers: HEADERS })
  if (!saved.data?.[0]) return NextResponse.json({ ok: false, error: "MILESTONE_NOT_FOUND" }, { status: 404, headers: HEADERS })
  await supabaseRest("gh_productivity_activity", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ id: crypto.randomUUID(), owner_id: gateResult.auth.userId, project_id: saved.data[0].project_id, actor_user_id: gateResult.auth.userId, event_type: "milestone_updated", subject_id: id, summary: `Milestone updated: ${String(saved.data[0].title).slice(0, 140)}`, created_at: new Date().toISOString() }) })
  return NextResponse.json({ ok: true, milestone: saved.data[0] }, { headers: HEADERS })
}
export async function DELETE(request: Request) {
  const gateResult = await gate(request, true); if ("response" in gateResult) return gateResult.response
  const url = new URL(request.url), id = url.searchParams.get("id") || ""
  if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "INVALID_MILESTONE_ID" }, { status: 400, headers: HEADERS })
  const deleted = await supabaseRest(`gh_productivity_milestones?id=eq.${encodeURIComponent(id)}&owner_id=eq.${encodeURIComponent(gateResult.auth.userId)}`, { method: "DELETE", headers: { Prefer: "return=minimal" } })
  if (!deleted.ok) return NextResponse.json({ ok: false, error: "MILESTONE_DELETE_FAILED" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true }, { headers: HEADERS })
}
