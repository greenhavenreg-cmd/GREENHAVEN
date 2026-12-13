import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { authorizeResearchProject } from "@/lib/server/research/access"
import { getServiceSupabaseConfig, supabaseRest } from "@/lib/server/supabase/rest-client"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const NO_STORE = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization", "X-Content-Type-Options": "nosniff" }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const clean = (value: unknown, max: number) => typeof value === "string" ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, max) : ""

type AuditRow = { id: string; actor_user_id: string; action: string; target_type: string; target_id: string | null; details: Record<string, unknown>; created_at: string }

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: NO_STORE })
  const { id } = await context.params
  if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "NOT_FOUND" }, { status: 404, headers: NO_STORE })
  const rate = await checkDurableRateLimit(`research-workspace-read:${auth.userId}`, 60, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: NO_STORE })
  if (!getServiceSupabaseConfig()) return NextResponse.json({ ok: false, error: "RESEARCH_STORAGE_UNAVAILABLE" }, { status: 503, headers: NO_STORE })
  const access = await authorizeResearchProject(id, auth.userId, "responses.read")
  if (!access.ok) return NextResponse.json({ ok: false, error: access.reason === "unavailable" ? "RESEARCH_STORAGE_UNAVAILABLE" : "NOT_FOUND" }, { status: access.reason === "unavailable" ? 503 : 404, headers: NO_STORE })
  const result = await supabaseRest<AuditRow[]>(`gh_research_audit_events?project_id=eq.${encodeURIComponent(id)}&select=id,actor_user_id,action,target_type,target_id,details,created_at&order=created_at.desc&limit=50`, { maxResponseBytes: 512 * 1024 })
  if (!result.ok || !Array.isArray(result.data)) return NextResponse.json({ ok: false, error: "WORKSPACE_ACTIVITY_UNAVAILABLE" }, { status: 503, headers: NO_STORE })
  const events = result.data.map((row) => {
    const details = row.details && typeof row.details === "object" ? row.details : {}
    const action = clean(row.action, 80)
    const safeDetails: Record<string, unknown> = {}
    if (action === "workspace.note") safeDetails.note = clean(details.note, 1200)
    if (action.startsWith("member.")) {
      safeDetails.memberUserId = clean(details.memberUserId, 256)
      safeDetails.role = clean(details.role, 32)
      safeDetails.status = clean(details.status, 32)
    }
    if (action.startsWith("evidence.")) {
      safeDetails.mediaKind = clean(details.media_kind, 32)
      safeDetails.responseId = clean(details.response_id, 80)
    }
    if (action === "report.exported") {
      safeDetails.reportType = clean(details.reportType, 60)
      safeDetails.coverage = clean(details.coverage, 32)
      safeDetails.asOf = clean(details.asOf, 40)
      safeDetails.responseRows = Number.isSafeInteger(Number(details.responseRows)) ? Number(details.responseRows) : 0
      safeDetails.minimumCell = Number.isSafeInteger(Number(details.minimumCell)) ? Number(details.minimumCell) : 0
      safeDetails.questionCount = Number.isSafeInteger(Number(details.questionCount)) ? Number(details.questionCount) : 0
    }
    return { id: row.id, actorUserId: clean(row.actor_user_id, 256), action, targetType: clean(row.target_type, 80), targetId: clean(row.target_id, 160), details: safeDetails, createdAt: row.created_at }
  })
  return NextResponse.json({ ok: true, events, role: access.role, canWrite: access.role === "owner" || access.role === "editor" }, { headers: NO_STORE })
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: NO_STORE })
  const { id } = await context.params
  if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "NOT_FOUND" }, { status: 404, headers: NO_STORE })
  const rate = await checkDurableRateLimit(`research-workspace-note:${auth.userId}`, 20, 60 * 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: NO_STORE })
  const parsed = await readBoundedJson(request, 4 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: NO_STORE })
  const note = clean(parsed.value.note, 1200).trim()
  if (note.length < 3) return NextResponse.json({ ok: false, error: "NOTE_TOO_SHORT" }, { status: 400, headers: NO_STORE })
  if (!getServiceSupabaseConfig()) return NextResponse.json({ ok: false, error: "RESEARCH_STORAGE_UNAVAILABLE" }, { status: 503, headers: NO_STORE })
  const access = await authorizeResearchProject(id, auth.userId, "responses.read")
  if (!access.ok) return NextResponse.json({ ok: false, error: access.reason === "unavailable" ? "RESEARCH_STORAGE_UNAVAILABLE" : "NOT_FOUND" }, { status: access.reason === "unavailable" ? 503 : 404, headers: NO_STORE })
  if (access.role !== "owner" && access.role !== "editor") return NextResponse.json({ ok: false, error: "EDITOR_ACCESS_REQUIRED" }, { status: 403, headers: NO_STORE })
  const saved = await supabaseRest<Array<{ id: string; created_at: string }>>("gh_research_audit_events?select=id,created_at", {
    method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify({ project_id: id, actor_user_id: auth.userId, action: "workspace.note", target_type: "workspace_note", details: { note } }),
  })
  if (!saved.ok || !saved.data?.[0]) return NextResponse.json({ ok: false, error: "WORKSPACE_NOTE_SAVE_FAILED" }, { status: 503, headers: NO_STORE })
  return NextResponse.json({ ok: true, note: { id: saved.data[0].id, createdAt: saved.data[0].created_at } }, { status: 201, headers: NO_STORE })
}
