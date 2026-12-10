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
const clean = (v: unknown, n: number) => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n) : ""
async function gate(req: Request, write = false) {
  const auth = await resolveAuthenticatedUser(req.headers)
  if (!auth) return { error: NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: H }) }
  const rate = await checkDurableRateLimit(`productivity-approvals-${write ? "write" : "read"}:${auth.userId}`, write ? 20 : 50, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return { error: NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: H }) }
  if (!await hasPremiumServiceEntitlement(auth.userId, "productivity_workspace")) return { error: NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: H }) }
  if (!getServiceSupabaseConfig()) return { error: NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: H }) }
  return { userId: auth.userId }
}
export async function GET(req: Request) {
  const g = await gate(req); if ("error" in g) return g.error
  const rows = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_approvals?or=(requested_by.eq.${g.userId},reviewer_user_id.eq.${g.userId})&select=id,owner_id,project_id,requested_by,reviewer_user_id,subject_type,subject_id,title,details,status,decision_note,decided_at,created_at&order=created_at.desc&limit=100`)
  if (!rows.ok) return NextResponse.json({ ok: false, error: "APPROVALS_UNAVAILABLE" }, { status: 503, headers: H })
  return NextResponse.json({ ok: true, approvals: (rows.data ?? []).map(row => ({ ...row, canDecide: row.reviewer_user_id === g.userId })) }, { headers: H })
}
export async function POST(req: Request) {
  const g = await gate(req, true); if ("error" in g) return g.error
  const parsed = await readBoundedJson(req, 4096)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: H })
  const body = parsed.value, action = clean(body.action, 16), id = clean(body.id, 40)
  if (action === "request") {
    const projectId = clean(body.projectId, 40), subjectType = clean(body.subjectType, 16)
    const subjectId = clean(body.subjectId, 40), reviewer = clean(body.reviewerUserId, 40)
    const title = clean(body.title, 160), details = clean(body.details, 2000)
    if (!UUID.test(projectId) || !UUID.test(subjectId) || !UUID.test(reviewer) || reviewer === g.userId || !["task", "milestone", "workflow"].includes(subjectType) || title.length < 2) {
      return NextResponse.json({ ok: false, error: "INVALID_APPROVAL" }, { status: 400, headers: H })
    }
    const project = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_projects?id=eq.${projectId}&owner_id=eq.${g.userId}&select=id&limit=1`)
    if (!project.ok || !project.data?.length) return NextResponse.json({ ok: false, error: "PROJECT_NOT_FOUND" }, { status: 404, headers: H })
    const subjectTable = subjectType === "task" ? "gh_productivity_tasks" : subjectType === "milestone" ? "gh_productivity_milestones" : "gh_productivity_workflows"
    const subject = await supabaseRest<Array<Record<string, unknown>>>(`${subjectTable}?id=eq.${subjectId}&owner_id=eq.${g.userId}&select=id${subjectType === "workflow" ? "" : ",project_id"}&limit=1`)
    if (!subject.ok || !subject.data?.[0] || (subjectType !== "workflow" && String(subject.data[0].project_id) !== projectId)) {
      return NextResponse.json({ ok: false, error: "APPROVAL_SUBJECT_NOT_FOUND" }, { status: 404, headers: H })
    }
    const member = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_project_members?project_id=eq.${projectId}&owner_id=eq.${g.userId}&member_user_id=eq.${reviewer}&status=eq.active&select=id&limit=1`)
    if (!member.ok || !member.data?.length) return NextResponse.json({ ok: false, error: "REVIEWER_NOT_ACTIVE_MEMBER" }, { status: 400, headers: H })
    const created = await supabaseRest<Record<string, unknown>>("rpc/gh_productivity_request_approval", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ p_approval_id: crypto.randomUUID(), p_owner_id: g.userId, p_project_id: projectId, p_requester_user_id: g.userId, p_reviewer_user_id: reviewer, p_subject_type: subjectType, p_subject_id: subjectId, p_title: title, p_details: details }),
    })
    if (!created.ok) return NextResponse.json({ ok: false, error: "APPROVAL_REQUEST_UNAVAILABLE" }, { status: 503, headers: H })
    if (created.data?.ok !== true) return NextResponse.json({ ok: false, error: String(created.data?.error || "APPROVAL_REQUEST_FAILED") }, { status: 409, headers: H })
    return NextResponse.json({ ok: true, approval: created.data }, { status: 201, headers: H })
  }
  if (action !== "decide" || !UUID.test(id) || !["approved", "rejected"].includes(String(body.decision))) {
    return NextResponse.json({ ok: false, error: "INVALID_DECISION" }, { status: 400, headers: H })
  }
  const decision = await supabaseRest<Record<string, unknown>>("rpc/gh_productivity_decide_approval", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ p_approval_id: id, p_reviewer_user_id: g.userId, p_decision: body.decision, p_note: clean(body.note, 1000) }),
  })
  if (!decision.ok) return NextResponse.json({ ok: false, error: "APPROVAL_DECISION_UNAVAILABLE" }, { status: 503, headers: H })
  if (decision.data?.ok !== true) {
    const error = String(decision.data?.error || "APPROVAL_NOT_FOUND_OR_ALREADY_DECIDED")
    return NextResponse.json({ ok: false, error }, { status: error === "ACTIVE_PROJECT_MEMBERSHIP_REQUIRED" ? 403 : 409, headers: H })
  }
  return NextResponse.json({ ok: true, approval: decision.data }, { headers: H })
}
