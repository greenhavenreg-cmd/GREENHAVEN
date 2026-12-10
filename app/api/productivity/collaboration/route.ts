import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { getServiceSupabaseConfig, supabaseRest } from "@/lib/server/supabase/rest-client"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { hasPremiumServiceEntitlement } from "@/lib/server/membership/premium-entitlement"
import { getByPiUsername } from "@/lib/server/identity/pi-identity-store"
import { PRODUCTIVITY_MEMBER_ROLES } from "@/lib/server/productivity/contracts"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const H = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization", "X-Content-Type-Options": "nosniff" }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const ROLES = PRODUCTIVITY_MEMBER_ROLES
const clean = (v: unknown, n: number) => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n) : ""
async function gate(req: Request, write = false) {
  const auth = await resolveAuthenticatedUser(req.headers)
  if (!auth) return { error: NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: H }) }
  const rl = await checkDurableRateLimit(`productivity-collaboration-${write ? "write" : "read"}:${auth.userId}`, write ? 24 : 50, 60_000, { onUnavailable: "deny" })
  if (!rl.ok) return { error: NextResponse.json({ ok: false, error: durableRateLimitCode(rl) }, { status: durableRateLimitStatus(rl), headers: H }) }
  if (!await hasPremiumServiceEntitlement(auth.userId, "productivity_workspace")) return { error: NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: H }) }
  if (!getServiceSupabaseConfig()) return { error: NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: H }) }
  return { userId: auth.userId }
}
async function projectOwner(projectId: string, userId: string) {
  const r = await supabaseRest<Array<{ id: string; name: string }>>(`gh_productivity_projects?id=eq.${encodeURIComponent(projectId)}&owner_id=eq.${encodeURIComponent(userId)}&select=id,name&limit=1`)
  return r.ok ? r.data?.[0] ?? null : null
}
async function managerProject(projectId: string, userId: string) {
  const owned = await projectOwner(projectId, userId)
  if (owned) return { ownerId: userId, project: owned }
  const membership = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_project_members?project_id=eq.${encodeURIComponent(projectId)}&member_user_id=eq.${encodeURIComponent(userId)}&role=eq.admin&status=eq.active&select=owner_id&limit=1`)
  const ownerId = membership.ok ? String(membership.data?.[0]?.owner_id ?? "") : ""
  if (!UUID.test(ownerId)) return null
  const project = await projectOwner(projectId, ownerId)
  return project ? { ownerId, project } : null
}
async function activity(ownerId: string, projectId: string, actor: string, event: string, subject: string | null, summary: string) {
  await supabaseRest("gh_productivity_activity", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ id: crypto.randomUUID(), owner_id: ownerId, project_id: projectId, actor_user_id: actor, event_type: event, subject_id: subject, summary, created_at: new Date().toISOString() }) })
}
export async function GET(req: Request) {
  const g = await gate(req); if ("error" in g) return g.error
  const projectId = new URL(req.url).searchParams.get("projectId")
  if (projectId && !UUID.test(projectId)) return NextResponse.json({ ok: false, error: "INVALID_PROJECT_ID" }, { status: 400, headers: H })
  let scopedOwnerId = g.userId
  if (projectId && !await projectOwner(projectId, g.userId)) {
    const membership = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_project_members?project_id=eq.${encodeURIComponent(projectId)}&member_user_id=eq.${encodeURIComponent(g.userId)}&status=eq.active&select=owner_id&limit=1`)
    if (!membership.ok || !membership.data?.[0]) return NextResponse.json({ ok: false, error: "PROJECT_NOT_FOUND" }, { status: 404, headers: H })
    scopedOwnerId = String(membership.data[0].owner_id)
  }
  const [members, invitations, inbox] = await Promise.all([
    supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_project_members?${projectId ? `owner_id=eq.${encodeURIComponent(scopedOwnerId)}&project_id=eq.${encodeURIComponent(projectId)}&` : `member_user_id=eq.${encodeURIComponent(g.userId)}&` }select=id,owner_id,project_id,member_user_id,role,status,created_at&order=created_at.desc&limit=200`),
    supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_invitations?invited_by=eq.${encodeURIComponent(g.userId)}&${projectId ? `project_id=eq.${encodeURIComponent(projectId)}&` : ""}select=id,owner_id,project_id,invitee_user_id,role,status,expires_at,created_at&order=created_at.desc&limit=100`),
    supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_invitations?invitee_user_id=eq.${encodeURIComponent(g.userId)}&status=eq.pending&select=id,owner_id,project_id,invited_by,role,status,expires_at,created_at&order=created_at.desc&limit=50`),
  ])
  if (!members.ok || !invitations.ok || !inbox.ok) return NextResponse.json({ ok: false, error: "COLLABORATION_UNAVAILABLE" }, { status: 503, headers: H })
  let events: Array<Record<string, unknown>> = []
  if (projectId) {
    const e = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_activity?project_id=eq.${encodeURIComponent(projectId)}&owner_id=eq.${encodeURIComponent(scopedOwnerId)}&select=id,actor_user_id,event_type,subject_id,summary,created_at&order=created_at.desc&limit=100`)
    if (e.ok && Array.isArray(e.data)) events = e.data
  }
  return NextResponse.json({ ok: true, members: members.data ?? [], invitations: invitations.data ?? [], inbox: inbox.data ?? [], activity: events }, { headers: H })
}
export async function POST(req: Request) {
  const g = await gate(req, true); if ("error" in g) return g.error
  const p = await readBoundedJson(req, 4096); if (!p.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: H })
  const b = p.value, action = clean(b.action, 24), projectId = clean(b.projectId, 40)
  if (action !== "invite" || !UUID.test(projectId)) return NextResponse.json({ ok: false, error: "INVALID_ACTION" }, { status: 400, headers: H })
  const managed = await managerProject(projectId, g.userId); if (!managed) return NextResponse.json({ ok: false, error: "PROJECT_NOT_FOUND" }, { status: 404, headers: H })
  const inviteeInput = clean(b.inviteeUsername ?? b.inviteeUserId, 64).replace(/^@/, ""), role = clean(b.role, 16)
  if (inviteeInput.length < 2 || (!UUID.test(inviteeInput) && !/^[A-Za-z0-9_.-]{2,64}$/.test(inviteeInput)) || !ROLES.includes(role as typeof ROLES[number])) return NextResponse.json({ ok: false, error: "INVALID_INVITATION" }, { status: 400, headers: H })
  const resolved = UUID.test(inviteeInput) ? { ghUserId: inviteeInput } : await getByPiUsername(inviteeInput)
  const invitee = resolved?.ghUserId ?? ""
  if (!UUID.test(invitee) || invitee === managed.ownerId) return NextResponse.json({ ok: false, error: "INVITEE_NOT_FOUND_OR_AMBIGUOUS" }, { status: 404, headers: H })
  const existingMember = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_project_members?project_id=eq.${projectId}&owner_id=eq.${managed.ownerId}&member_user_id=eq.${invitee}&status=eq.active&select=id&limit=1`)
  if (existingMember.ok && existingMember.data?.length) return NextResponse.json({ ok: false, error: "ALREADY_PROJECT_MEMBER" }, { status: 409, headers: H })
  const now = new Date(), expires = new Date(now.getTime() + 7 * 86400_000)
  const saved = await supabaseRest<Array<Record<string, unknown>>>("gh_productivity_invitations?select=id,project_id,invitee_user_id,role,status,expires_at", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ id: crypto.randomUUID(), owner_id: managed.ownerId, project_id: projectId, invitee_user_id: invitee, invited_by: g.userId, role, status: "pending", expires_at: expires.toISOString(), created_at: now.toISOString(), updated_at: now.toISOString() }) })
  if (!saved.ok || !saved.data?.[0]) return NextResponse.json({ ok: false, error: "INVITATION_CREATE_FAILED_OR_ALREADY_PENDING" }, { status: 409, headers: H })
  await activity(managed.ownerId, projectId, g.userId, "member_invited", String(saved.data[0].id), `Invited account ${invitee.slice(0, 8)} as ${role}`)
  return NextResponse.json({ ok: true, invitation: saved.data[0] }, { status: 201, headers: H })
}
export async function PATCH(req: Request) {
  const g = await gate(req, true); if ("error" in g) return g.error
  const parsed = await readBoundedJson(req, 4096)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: H })
  const body = parsed.value, action = clean(body.action, 24), id = clean(body.id, 40)
  if (action === "accept") {
    if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "INVALID_ID" }, { status: 400, headers: H })
    const accepted = await supabaseRest<Record<string, unknown>>("rpc/gh_productivity_accept_invitation", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ p_invitation_id: id, p_user_id: g.userId }),
    })
    if (!accepted.ok) return NextResponse.json({ ok: false, error: "INVITATION_ACCEPTANCE_UNAVAILABLE" }, { status: 503, headers: H })
    if (accepted.data?.ok !== true) {
      const error = String(accepted.data?.error || "INVITATION_NOT_FOUND")
      return NextResponse.json({ ok: false, error }, { status: error === "INVITATION_EXPIRED" ? 410 : 409, headers: H })
    }
    return NextResponse.json({ ok: true, projectId: accepted.data.project_id, role: accepted.data.role }, { headers: H })
  }
  if (action === "revoke") {
    if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "INVALID_ID" }, { status: 400, headers: H })
    const invitations = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_invitations?id=eq.${id}&select=id,owner_id,project_id&limit=1`)
    const invitation = invitations.ok ? invitations.data?.[0] : null
    if (!invitation) return NextResponse.json({ ok: false, error: "INVITATION_NOT_FOUND" }, { status: 404, headers: H })
    const manager = await managerProject(String(invitation.project_id), g.userId)
    if (!manager || manager.ownerId !== String(invitation.owner_id)) return NextResponse.json({ ok: false, error: "PROJECT_MANAGER_REQUIRED" }, { status: 403, headers: H })
    const revoked = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_invitations?id=eq.${id}&owner_id=eq.${encodeURIComponent(manager.ownerId)}&status=eq.pending`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ status: "revoked", updated_at: new Date().toISOString() }) })
    if (!revoked.ok || !revoked.data?.length) return NextResponse.json({ ok: false, error: "INVITATION_NOT_PENDING_OR_REVOKE_FAILED" }, { status: 409, headers: H })
    await activity(manager.ownerId, String(invitation.project_id), g.userId, "invitation_revoked", id, "A pending project invitation was revoked")
    return NextResponse.json({ ok: true }, { headers: H })
  }
  if (!["change_role", "remove_member"].includes(action)) return NextResponse.json({ ok: false, error: "INVALID_ACTION" }, { status: 400, headers: H })
  const projectId = clean(body.projectId, 40), memberId = clean(body.memberUserId, 40)
  if (!UUID.test(projectId) || !UUID.test(memberId)) return NextResponse.json({ ok: false, error: "INVALID_MEMBER" }, { status: 400, headers: H })
  const managed = await managerProject(projectId, g.userId)
  if (!managed) return NextResponse.json({ ok: false, error: "PROJECT_MANAGER_REQUIRED" }, { status: 403, headers: H })
  if (memberId === managed.ownerId) return NextResponse.json({ ok: false, error: "CANNOT_CHANGE_PROJECT_OWNER" }, { status: 400, headers: H })
  if (action === "change_role") {
    const role = clean(body.role, 16)
    if (!ROLES.includes(role as typeof ROLES[number])) return NextResponse.json({ ok: false, error: "INVALID_ROLE" }, { status: 400, headers: H })
    if (role === "viewer") {
      const unassigned = await supabaseRest(`gh_productivity_tasks?owner_id=eq.${managed.ownerId}&project_id=eq.${projectId}&assigned_to=eq.${memberId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ assigned_to: null, updated_at: new Date().toISOString() }) })
      if (!unassigned.ok) return NextResponse.json({ ok: false, error: "MEMBER_TASKS_UNASSIGN_FAILED" }, { status: 503, headers: H })
    }
    const changed = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_project_members?project_id=eq.${projectId}&owner_id=eq.${managed.ownerId}&member_user_id=eq.${memberId}&select=id`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ role, updated_at: new Date().toISOString() }) })
    if (!changed.ok || !changed.data?.length) return NextResponse.json({ ok: false, error: "MEMBER_NOT_FOUND" }, { status: 404, headers: H })
    await activity(managed.ownerId, projectId, g.userId, "member_role_changed", null, `Changed member role to ${role}`)
    return NextResponse.json({ ok: true }, { headers: H })
  }
  const unassigned = await supabaseRest(`gh_productivity_tasks?owner_id=eq.${managed.ownerId}&project_id=eq.${projectId}&assigned_to=eq.${memberId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ assigned_to: null, updated_at: new Date().toISOString() }) })
  if (!unassigned.ok) return NextResponse.json({ ok: false, error: "MEMBER_TASKS_UNASSIGN_FAILED" }, { status: 503, headers: H })
  const removed = await supabaseRest(`gh_productivity_project_members?project_id=eq.${projectId}&owner_id=eq.${managed.ownerId}&member_user_id=eq.${memberId}`, { method: "DELETE", headers: { Prefer: "return=minimal" } })
  if (!removed.ok) return NextResponse.json({ ok: false, error: "MEMBER_REMOVE_FAILED" }, { status: 503, headers: H })
  await activity(managed.ownerId, projectId, g.userId, "member_removed", null, "A project member was removed")
  return NextResponse.json({ ok: true }, { headers: H })
}
