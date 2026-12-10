import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { getServiceSupabaseConfig, supabaseRest } from "@/lib/server/supabase/rest-client"
import { hasPremiumServiceEntitlement } from "@/lib/server/membership/premium-entitlement"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const HEADERS = {
  "Cache-Control": "private, no-store",
  Vary: "Cookie, Authorization",
  "X-Content-Type-Options": "nosniff",
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
type Row = Record<string, unknown>

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS })

  const rate = await checkDurableRateLimit(`productivity-team-analytics:${auth.userId}`, 30, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS })
  if (!await hasPremiumServiceEntitlement(auth.userId, "productivity_workspace")) {
    return NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: HEADERS })
  }
  if (!getServiceSupabaseConfig()) return NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: HEADERS })

  const projectId = new URL(request.url).searchParams.get("projectId") || ""
  if (!UUID.test(projectId)) return NextResponse.json({ ok: false, error: "INVALID_PROJECT_ID" }, { status: 400, headers: HEADERS })

  let ownerId = auth.userId
  let projectResult = await supabaseRest<Row[]>(`gh_productivity_projects?id=eq.${projectId}&owner_id=eq.${auth.userId}&select=id,name&limit=1`)
  if (!projectResult.ok) return NextResponse.json({ ok: false, error: "PROJECT_LOOKUP_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  let projectRows = projectResult.data

  if (projectRows.length === 0) {
    const membershipResult = await supabaseRest<Row[]>(`gh_productivity_project_members?project_id=eq.${projectId}&member_user_id=eq.${auth.userId}&status=eq.active&select=owner_id&limit=1`)
    if (!membershipResult.ok) return NextResponse.json({ ok: false, error: "PROJECT_ACCESS_UNAVAILABLE" }, { status: 503, headers: HEADERS })
    const membership = membershipResult.data[0]
    if (!membership) return NextResponse.json({ ok: false, error: "PROJECT_NOT_FOUND" }, { status: 404, headers: HEADERS })
    ownerId = String(membership.owner_id || "")
    if (!UUID.test(ownerId)) return NextResponse.json({ ok: false, error: "PROJECT_NOT_FOUND" }, { status: 404, headers: HEADERS })
    projectResult = await supabaseRest<Row[]>(`gh_productivity_projects?id=eq.${projectId}&owner_id=eq.${ownerId}&select=id,name&limit=1`)
    if (!projectResult.ok) return NextResponse.json({ ok: false, error: "PROJECT_LOOKUP_UNAVAILABLE" }, { status: 503, headers: HEADERS })
    projectRows = projectResult.data
  }

  const project = projectRows[0]
  if (!project) return NextResponse.json({ ok: false, error: "PROJECT_NOT_FOUND" }, { status: 404, headers: HEADERS })

  const [membersResult, tasksResult, milestonesResult, approvalsResult, activityResult] = await Promise.all([
    supabaseRest<Row[]>(`gh_productivity_project_members?project_id=eq.${projectId}&owner_id=eq.${ownerId}&status=eq.active&select=member_user_id,role,created_at&limit=200`),
    supabaseRest<Row[]>(`gh_productivity_tasks?owner_id=eq.${ownerId}&project_id=eq.${projectId}&select=id,title,status,priority,assigned_to,due_at,updated_at&limit=1000`),
    supabaseRest<Row[]>(`gh_productivity_milestones?owner_id=eq.${ownerId}&project_id=eq.${projectId}&select=id,status,due_at&limit=500`),
    supabaseRest<Row[]>(`gh_productivity_approvals?owner_id=eq.${ownerId}&project_id=eq.${projectId}&select=id,status&limit=500`),
    supabaseRest<Row[]>(`gh_productivity_activity?owner_id=eq.${ownerId}&project_id=eq.${projectId}&select=id,event_type,created_at&order=created_at.desc&limit=100`),
  ])
  if (!membersResult.ok || !tasksResult.ok || !milestonesResult.ok || !approvalsResult.ok || !activityResult.ok) {
    return NextResponse.json({ ok: false, error: "TEAM_ANALYTICS_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  }

  const members = membersResult.data
  const tasks = tasksResult.data
  const milestones = milestonesResult.data
  const approvals = approvalsResult.data
  const activity = activityResult.data
  const byAssignee = new Map<string, { assigned: number; done: number; blocked: number; overdue: number }>()
  const now = Date.now()
  for (const task of tasks) {
    const key = String(task.assigned_to || "unassigned")
    const stats = byAssignee.get(key) || { assigned: 0, done: 0, blocked: 0, overdue: 0 }
    stats.assigned += 1
    if (task.status === "done") stats.done += 1
    if (task.status === "blocked") stats.blocked += 1
    if (task.status !== "done" && task.due_at && Date.parse(String(task.due_at)) < now) stats.overdue += 1
    byAssignee.set(key, stats)
  }

  return NextResponse.json({
    ok: true,
    project,
    team: {
      members: members.length,
      roles: Object.fromEntries(["admin", "editor", "member", "viewer"].map((role) => [role, members.filter((member) => member.role === role).length])),
    },
    tasks: {
      total: tasks.length,
      done: tasks.filter((task) => task.status === "done").length,
      blocked: tasks.filter((task) => task.status === "blocked").length,
      overdue: tasks.filter((task) => task.status !== "done" && task.due_at && Date.parse(String(task.due_at)) < now).length,
      byAssignee: Array.from(byAssignee, ([userId, stats]) => ({ userId, ...stats, completionRate: stats.assigned ? Math.round(stats.done / stats.assigned * 100) : 0 })),
    },
    milestones: { total: milestones.length, done: milestones.filter((item) => item.status === "done").length, atRisk: milestones.filter((item) => item.status === "at_risk").length },
    approvals: { pending: approvals.filter((item) => item.status === "pending").length, approved: approvals.filter((item) => item.status === "approved").length, rejected: approvals.filter((item) => item.status === "rejected").length },
    activity,
    generatedAt: new Date().toISOString(),
  }, { headers: HEADERS })
}
