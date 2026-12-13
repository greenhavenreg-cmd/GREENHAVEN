import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { getServiceSupabaseConfig, supabaseRest } from "@/lib/server/supabase/rest-client"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { hasPremiumServiceEntitlement } from "@/lib/server/membership/premium-entitlement"
import { canBeAssignedProductivityTask } from "@/lib/server/productivity/contracts"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const HEADERS = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization", "X-Content-Type-Options": "nosniff" }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const clean = (v: unknown, max: number) => typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C-\u001F\u007F]/g, "").trim().slice(0, max) : ""
const statuses = ["todo", "in_progress", "blocked", "done"] as const
const priorities = ["low", "normal", "high", "urgent"] as const
async function gate(request: Request, action: string) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return { response: NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS }) }
  const rate = await checkDurableRateLimit(`productivity-task-${action}:${auth.userId}`, action === "read" ? 60 : 30, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return { response: NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS }) }
  if (!await hasPremiumServiceEntitlement(auth.userId, "productivity_workspace")) return { response: NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: HEADERS }) }
  if (!getServiceSupabaseConfig()) return { response: NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: HEADERS }) }
  return { auth }
}
export async function GET(request: Request) {
  const result = await gate(request, "read"); if ("response" in result) return result.response
  const url = new URL(request.url), status = url.searchParams.get("status")
  const statusFilter = status && statuses.includes(status as typeof statuses[number]) ? `&status=eq.${status}` : ""
  const [rows, memberships] = await Promise.all([
    supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_tasks?owner_id=eq.${encodeURIComponent(result.auth.userId)}&select=id,title,description,status,priority,due_at,project_id,project_label,created_at,updated_at&order=updated_at.desc&limit=100${statusFilter}`, { maxResponseBytes: 512 * 1024 }),
    supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_project_members?member_user_id=eq.${encodeURIComponent(result.auth.userId)}&status=eq.active&select=owner_id,project_id,role&limit=200`),
  ])
  if (!rows.ok || !Array.isArray(rows.data)) return NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const activeAssignments = (memberships.ok ? memberships.data ?? [] : []).filter(m => m.role !== "viewer")
  const projects = activeAssignments.map(m => String(m.project_id)).filter(x => UUID.test(x))
  let assigned: Record<string, unknown>[] = []
  if (projects.length) {
    const shared = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_tasks?assigned_to=eq.${encodeURIComponent(result.auth.userId)}&project_id=in.(${projects.join(",")})&select=id,title,description,status,priority,due_at,project_id,project_label,assigned_to,recurrence_rule_id,created_at,updated_at&order=updated_at.desc&limit=100${statusFilter}`, { maxResponseBytes: 512 * 1024 })
    if (!shared.ok || !Array.isArray(shared.data)) return NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: HEADERS })
    const roleByProject = new Map(activeAssignments.map(m => [String(m.project_id), String(m.role)]))
    assigned = shared.data.map(task => ({ ...task, assigned_to_me: true, assignee_role: roleByProject.get(String(task.project_id)) ?? "member" }))
  }
  const byId = new Map<string, Record<string, unknown>>()
  for (const task of [...(rows.data ?? []), ...assigned]) byId.set(String(task.id), task)
  return NextResponse.json({ ok: true, tasks: Array.from(byId.values()).sort((a,b)=>Date.parse(String(b.updated_at))-Date.parse(String(a.updated_at))) }, { headers: HEADERS })
}
export async function POST(request: Request) {
  const result = await gate(request, "write"); if ("response" in result) return result.response
  const parsed = await readBoundedJson(request, 8 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: HEADERS })
  const body = parsed.value, title = clean(body.title, 160), description = clean(body.description, 2000)
  const priority = priorities.includes(body.priority as typeof priorities[number]) ? body.priority : "normal"
  const dueAt = body.dueAt ? new Date(String(body.dueAt)) : null
  if (title.length < 2 || (body.dueAt && (!dueAt || !Number.isFinite(dueAt.getTime()) || dueAt.getTime() < Date.now() - 60_000 || dueAt.getTime() > Date.now() + 730 * 86400_000))) return NextResponse.json({ ok: false, error: "INVALID_TASK" }, { status: 400, headers: HEADERS })
  const projectId = body.projectId ? clean(body.projectId, 40) : null
  let projectName = clean(body.projectLabel, 80) || null
  if (projectId && !UUID.test(projectId)) return NextResponse.json({ ok: false, error: "INVALID_PROJECT_ID" }, { status: 400, headers: HEADERS })
  if (projectId) {
    const project = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_projects?id=eq.${encodeURIComponent(projectId)}&owner_id=eq.${encodeURIComponent(result.auth.userId)}&select=id,name&limit=1`)
    if (!project.ok || !project.data?.[0]) return NextResponse.json({ ok: false, error: "PROJECT_NOT_FOUND" }, { status: 404, headers: HEADERS })
    projectName = String(project.data[0].name)
  }
  const assignedTo = body.assignedTo ? clean(body.assignedTo, 40) : null
  if (assignedTo) {
    if (!UUID.test(assignedTo) || !projectId) return NextResponse.json({ ok: false, error: "ASSIGNEE_REQUIRES_PROJECT" }, { status: 400, headers: HEADERS })
    const member = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_project_members?project_id=eq.${encodeURIComponent(projectId)}&owner_id=eq.${encodeURIComponent(result.auth.userId)}&member_user_id=eq.${encodeURIComponent(assignedTo)}&status=eq.active&select=id,role&limit=1`)
    if (!member.ok || !member.data?.[0] || !canBeAssignedProductivityTask(member.data[0].role)) return NextResponse.json({ ok: false, error: "ASSIGNEE_NOT_ACTIVE_PROJECT_MEMBER" }, { status: 400, headers: HEADERS })
  }
  const id = crypto.randomUUID(), now = new Date().toISOString()
  const saved = await supabaseRest<Array<Record<string, unknown>>>("gh_productivity_tasks?select=id,title,status,priority,due_at,project_id,project_label,created_at", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ id, owner_id: result.auth.userId, title, description, status: "todo", priority, due_at: dueAt?.toISOString() ?? null, project_id: projectId, project_label: projectName, ...(assignedTo ? { assigned_to: assignedTo } : {}), created_at: now, updated_at: now }) })
  if (!saved.ok || !saved.data?.[0]) return NextResponse.json({ ok: false, error: "TASK_SAVE_FAILED" }, { status: 503, headers: HEADERS })
  if (assignedTo && projectId) await supabaseRest("gh_productivity_activity", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ id: crypto.randomUUID(), owner_id: result.auth.userId, project_id: projectId, actor_user_id: result.auth.userId, event_type: "task_assigned", subject_id: id, summary: `Task assigned to account ${assignedTo.slice(0, 8)}`, created_at: now }) })
  return NextResponse.json({ ok: true, task: saved.data[0] }, { status: 201, headers: HEADERS })
}
export async function PATCH(request: Request) {
  const result = await gate(request, "write"); if ("response" in result) return result.response
  const parsed = await readBoundedJson(request, 8 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: HEADERS })
  const body = parsed.value, id = clean(body.id, 40)
  if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "INVALID_TASK_ID" }, { status: 400, headers: HEADERS })
  const ownedTask = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_tasks?id=eq.${encodeURIComponent(id)}&owner_id=eq.${encodeURIComponent(result.auth.userId)}&select=id&limit=1`)
  const assignedTask = ownedTask.ok && ownedTask.data?.length ? null : await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_tasks?id=eq.${encodeURIComponent(id)}&assigned_to=eq.${encodeURIComponent(result.auth.userId)}&select=id,owner_id,project_id&limit=1`)
  if (assignedTask?.ok && assignedTask.data?.[0]) {
    const t = assignedTask.data[0]
    const member = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_project_members?project_id=eq.${encodeURIComponent(String(t.project_id))}&owner_id=eq.${encodeURIComponent(String(t.owner_id))}&member_user_id=eq.${encodeURIComponent(result.auth.userId)}&status=eq.active&select=id,role&limit=1`)
    if (!member.ok || !member.data?.[0] || !canBeAssignedProductivityTask(member.data[0].role)) return NextResponse.json({ ok: false, error: "PROJECT_MEMBERSHIP_REQUIRED" }, { status: 403, headers: HEADERS })
    const role = String(member.data[0].role), canEditDetails = role === "editor" || role === "admin"
    const allowedKeys = canEditDetails ? ["id", "title", "description", "status", "priority", "dueAt"] : ["id", "status"]
    if (Object.keys(body).some(key => !allowedKeys.includes(key))) return NextResponse.json({ ok: false, error: canEditDetails ? "ASSIGNEE_FIELDS_NOT_ALLOWED" : "ASSIGNEE_STATUS_ONLY" }, { status: 403, headers: HEADERS })
    const now = new Date().toISOString(), update: Record<string, unknown> = { updated_at: now }
    if (body.title !== undefined) { const title = clean(body.title, 160); if (title.length < 2) return NextResponse.json({ ok: false, error: "INVALID_TITLE" }, { status: 400, headers: HEADERS }); update.title = title }
    if (body.description !== undefined) update.description = clean(body.description, 2000)
    if (body.status !== undefined) { if (!statuses.includes(body.status as typeof statuses[number])) return NextResponse.json({ ok: false, error: "INVALID_STATUS" }, { status: 400, headers: HEADERS }); update.status = body.status; update.completed_at = body.status === "done" ? now : null }
    if (body.priority !== undefined) { if (!priorities.includes(body.priority as typeof priorities[number])) return NextResponse.json({ ok: false, error: "INVALID_PRIORITY" }, { status: 400, headers: HEADERS }); update.priority = body.priority }
    if (body.dueAt !== undefined) { if (body.dueAt === null || body.dueAt === "") update.due_at = null; else { const due = new Date(String(body.dueAt)); if (!Number.isFinite(due.getTime()) || due.getTime() > Date.now() + 1095 * 86400_000) return NextResponse.json({ ok: false, error: "INVALID_DUE_DATE" }, { status: 400, headers: HEADERS }); update.due_at = due.toISOString() } }
    if (Object.keys(update).length === 1) return NextResponse.json({ ok: false, error: "NO_TASK_CHANGES" }, { status: 400, headers: HEADERS })
    const saved = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_tasks?id=eq.${encodeURIComponent(id)}&assigned_to=eq.${encodeURIComponent(result.auth.userId)}&select=id,title,description,status,priority,due_at,updated_at`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify(update) })
    if (!saved.ok || !saved.data?.[0]) return NextResponse.json({ ok: false, error: "TASK_UPDATE_FAILED" }, { status: 503, headers: HEADERS })
    if (t.project_id && (body.status === "done" || canEditDetails && Object.keys(body).some(key => ["title", "description", "priority", "dueAt"].includes(key)))) await supabaseRest("gh_productivity_activity", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ id: crypto.randomUUID(), owner_id: t.owner_id, project_id: t.project_id, actor_user_id: result.auth.userId, event_type: body.status === "done" ? "task_completed" : "task_updated", subject_id: id, summary: body.status === "done" ? "Assigned task marked complete" : "Assigned task details updated", created_at: now }) })
    return NextResponse.json({ ok: true, task: saved.data[0] }, { headers: HEADERS })
  }
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (body.title !== undefined) { const title = clean(body.title, 160); if (title.length < 2) return NextResponse.json({ ok: false, error: "INVALID_TITLE" }, { status: 400, headers: HEADERS }); patch.title = title }
  if (body.description !== undefined) patch.description = clean(body.description, 2000)
  if (body.status !== undefined) { if (!statuses.includes(body.status as typeof statuses[number])) return NextResponse.json({ ok: false, error: "INVALID_STATUS" }, { status: 400, headers: HEADERS }); patch.status = body.status; if (body.status === "done") patch.completed_at = new Date().toISOString(); else patch.completed_at = null }
  if (body.priority !== undefined) { if (!priorities.includes(body.priority as typeof priorities[number])) return NextResponse.json({ ok: false, error: "INVALID_PRIORITY" }, { status: 400, headers: HEADERS }); patch.priority = body.priority }
  if (body.dueAt !== undefined) { const date = body.dueAt ? new Date(String(body.dueAt)) : null; if (body.dueAt && (!date || !Number.isFinite(date.getTime()) || date.getTime() > Date.now() + 730 * 86400_000)) return NextResponse.json({ ok: false, error: "INVALID_DUE_DATE" }, { status: 400, headers: HEADERS }); patch.due_at = date?.toISOString() ?? null }
  if (body.projectId !== undefined) {
    const projectId = body.projectId ? clean(body.projectId, 40) : null
    if (projectId && !UUID.test(projectId)) return NextResponse.json({ ok: false, error: "INVALID_PROJECT_ID" }, { status: 400, headers: HEADERS })
    if (projectId) {
      const project = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_projects?id=eq.${encodeURIComponent(projectId)}&owner_id=eq.${encodeURIComponent(result.auth.userId)}&select=id,name&limit=1`)
      if (!project.ok || !project.data?.[0]) return NextResponse.json({ ok: false, error: "PROJECT_NOT_FOUND" }, { status: 404, headers: HEADERS })
      patch.project_label = String(project.data[0].name)
    }
    patch.project_id = projectId
    if (!projectId) patch.project_label = null
  }
  if (body.projectLabel !== undefined && body.projectId === undefined) patch.project_label = clean(body.projectLabel, 80) || null
  if (body.assignedTo !== undefined) {
    const assignedTo = body.assignedTo ? clean(body.assignedTo, 40) : null
    if (assignedTo) {
      if (!UUID.test(assignedTo)) return NextResponse.json({ ok: false, error: "INVALID_ASSIGNEE" }, { status: 400, headers: HEADERS })
      let projectId = String(patch.project_id ?? body.projectId ?? "")
      if (!projectId) {
        const existing = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_tasks?id=eq.${encodeURIComponent(id)}&owner_id=eq.${encodeURIComponent(result.auth.userId)}&select=project_id&limit=1`)
        if (!existing.ok) return NextResponse.json({ ok: false, error: "TASK_LOOKUP_FAILED" }, { status: 503, headers: HEADERS })
        projectId = String(existing.data?.[0]?.project_id ?? "")
      }
      if (!UUID.test(projectId)) return NextResponse.json({ ok: false, error: "ASSIGNEE_REQUIRES_PROJECT" }, { status: 400, headers: HEADERS })
      const member = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_project_members?project_id=eq.${encodeURIComponent(projectId)}&owner_id=eq.${encodeURIComponent(result.auth.userId)}&member_user_id=eq.${encodeURIComponent(assignedTo)}&status=eq.active&select=id,role&limit=1`)
      if (!member.ok || !member.data?.[0] || !canBeAssignedProductivityTask(member.data[0].role)) return NextResponse.json({ ok: false, error: "ASSIGNEE_NOT_ACTIVE_PROJECT_MEMBER" }, { status: 400, headers: HEADERS })
    }
    patch.assigned_to = assignedTo
  }
  const saved = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_tasks?id=eq.${encodeURIComponent(id)}&owner_id=eq.${encodeURIComponent(result.auth.userId)}&select=id,title,status,priority,due_at,project_id,project_label,updated_at`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify(patch) })
  if (!saved.ok) return NextResponse.json({ ok: false, error: "TASK_UPDATE_FAILED" }, { status: 503, headers: HEADERS })
  if (!saved.data?.[0]) return NextResponse.json({ ok: false, error: "TASK_NOT_FOUND" }, { status: 404, headers: HEADERS })
  if (body.assignedTo !== undefined && saved.data[0].project_id) await supabaseRest("gh_productivity_activity", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ id: crypto.randomUUID(), owner_id: result.auth.userId, project_id: saved.data[0].project_id, actor_user_id: result.auth.userId, event_type: "task_assigned", subject_id: id, summary: body.assignedTo ? `Task assignment changed to account ${String(body.assignedTo).slice(0, 8)}` : "Task assignment cleared", created_at: new Date().toISOString() }) })
  if (body.status === "done" && saved.data[0].project_id) await supabaseRest("gh_productivity_activity", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ id: crypto.randomUUID(), owner_id: result.auth.userId, project_id: saved.data[0].project_id, actor_user_id: result.auth.userId, event_type: "task_completed", subject_id: id, summary: "Task marked complete", created_at: new Date().toISOString() }) })
  return NextResponse.json({ ok: true, task: saved.data[0] }, { headers: HEADERS })
}
export async function DELETE(request: Request) {
  const result = await gate(request, "write"); if ("response" in result) return result.response
  const id = new URL(request.url).searchParams.get("id") || ""
  if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "INVALID_TASK_ID" }, { status: 400, headers: HEADERS })
  const deleted = await supabaseRest(`gh_productivity_tasks?id=eq.${encodeURIComponent(id)}&owner_id=eq.${encodeURIComponent(result.auth.userId)}`, { method: "DELETE", headers: { Prefer: "return=minimal" } })
  if (!deleted.ok) return NextResponse.json({ ok: false, error: "TASK_DELETE_FAILED" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true }, { headers: HEADERS })
}
