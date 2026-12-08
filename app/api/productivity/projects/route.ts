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
const clean = (v: unknown, max: number) => typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C-\u001F\u007F]/g, "").trim().slice(0, max) : ""
const colors = ["#2563eb", "#0891b2", "#059669", "#7c3aed", "#d97706", "#dc2626", "#64748b"]
async function gate(request: Request, action: "read" | "write") {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return { response: NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS }) }
  const rate = await checkDurableRateLimit(`productivity-project-${action}:${auth.userId}`, action === "read" ? 45 : 20, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return { response: NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS }) }
  if (!await hasPremiumServiceEntitlement(auth.userId, "productivity_workspace")) return { response: NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: HEADERS }) }
  if (!getServiceSupabaseConfig()) return { response: NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: HEADERS }) }
  return { auth }
}
export async function GET(request: Request) {
  const result = await gate(request, "read"); if ("response" in result) return result.response
  const [rows, memberships] = await Promise.all([
    supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_projects?owner_id=eq.${encodeURIComponent(result.auth.userId)}&select=id,name,description,color,status,start_at,target_at,created_at,updated_at&order=updated_at.desc&limit=100`, { maxResponseBytes: 512 * 1024 }),
    supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_project_members?member_user_id=eq.${encodeURIComponent(result.auth.userId)}&status=eq.active&select=project_id,role&limit=100`),
  ])
  if (!rows.ok || !Array.isArray(rows.data)) return NextResponse.json({ ok: false, error: "PROJECTS_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  // Membership lookup is best-effort: on an outage, return owned projects only.
  // Keep the success-only data field behind one explicit narrowing point.
  const membershipRows = memberships.ok ? memberships.data ?? [] : []
  const sharedIds = membershipRows.map(m => String(m.project_id)).filter(id => UUID.test(id))
  let shared: Record<string, unknown>[] = []
  if (sharedIds.length) { const r = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_projects?id=in.(${sharedIds.join(",")})&select=id,name,description,color,status,start_at,target_at,created_at,updated_at&limit=100`, { maxResponseBytes: 512 * 1024 }); if (!r.ok || !Array.isArray(r.data)) return NextResponse.json({ ok: false, error: "PROJECTS_UNAVAILABLE" }, { status: 503, headers: HEADERS }); shared = r.data.map(p => ({ ...p, shared: true, sharedRole: membershipRows.find(m => String(m.project_id) === String(p.id))?.role ?? "viewer" })) }
  const byId = new Map<string, Record<string, unknown>>(); for (const p of [...(rows.data ?? []), ...shared]) byId.set(String(p.id), p)
  return NextResponse.json({ ok: true, projects: Array.from(byId.values()) }, { headers: HEADERS })
}
export async function POST(request: Request) {
  const result = await gate(request, "write"); if ("response" in result) return result.response
  const parsed = await readBoundedJson(request, 6 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: HEADERS })
  const body = parsed.value, name = clean(body.name, 100), description = clean(body.description, 1000)
  const color = colors.includes(String(body.color)) ? String(body.color) : colors[0]
  const status = ["active", "paused", "completed", "archived"].includes(String(body.status)) ? String(body.status) : "active"
  const date = (value: unknown) => { if (!value) return null; const d = new Date(String(value)); return Number.isFinite(d.getTime()) ? d.toISOString() : "invalid" }
  const startAt = date(body.startAt), targetAt = date(body.targetAt)
  if (name.length < 2 || startAt === "invalid" || targetAt === "invalid" || (startAt && targetAt && Date.parse(targetAt) < Date.parse(startAt))) return NextResponse.json({ ok: false, error: "INVALID_PROJECT" }, { status: 400, headers: HEADERS })
  const now = new Date().toISOString(), id = crypto.randomUUID()
  const saved = await supabaseRest<Array<Record<string, unknown>>>("gh_productivity_projects?select=id,name,description,color,status,start_at,target_at,created_at,updated_at", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ id, owner_id: result.auth.userId, name, description, color, status, start_at: startAt, target_at: targetAt, created_at: now, updated_at: now }) })
  if (!saved.ok || !saved.data?.[0]) return NextResponse.json({ ok: false, error: "PROJECT_SAVE_FAILED" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true, project: saved.data[0] }, { status: 201, headers: HEADERS })
}
export async function PATCH(request: Request) {
  const result = await gate(request, "write"); if ("response" in result) return result.response
  const parsed = await readBoundedJson(request, 6 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: HEADERS })
  const body = parsed.value, id = clean(body.id, 40), patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "INVALID_PROJECT_ID" }, { status: 400, headers: HEADERS })
  if (body.name !== undefined) { const name = clean(body.name, 100); if (name.length < 2) return NextResponse.json({ ok: false, error: "INVALID_NAME" }, { status: 400, headers: HEADERS }); patch.name = name }
  if (body.description !== undefined) patch.description = clean(body.description, 1000)
  if (body.color !== undefined) { if (!colors.includes(String(body.color))) return NextResponse.json({ ok: false, error: "INVALID_COLOR" }, { status: 400, headers: HEADERS }); patch.color = body.color }
  if (body.status !== undefined) { if (!["active", "paused", "completed", "archived"].includes(String(body.status))) return NextResponse.json({ ok: false, error: "INVALID_STATUS" }, { status: 400, headers: HEADERS }); patch.status = body.status }
  const saved = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_projects?id=eq.${encodeURIComponent(id)}&owner_id=eq.${encodeURIComponent(result.auth.userId)}&select=id,name,description,color,status,start_at,target_at,updated_at`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify(patch) })
  if (!saved.ok) return NextResponse.json({ ok: false, error: "PROJECT_UPDATE_FAILED" }, { status: 503, headers: HEADERS })
  if (!saved.data?.[0]) return NextResponse.json({ ok: false, error: "PROJECT_NOT_FOUND" }, { status: 404, headers: HEADERS })
  return NextResponse.json({ ok: true, project: saved.data[0] }, { headers: HEADERS })
}
export async function DELETE(request: Request) {
  const result = await gate(request, "write"); if ("response" in result) return result.response
  const id = new URL(request.url).searchParams.get("id") || ""
  if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "INVALID_PROJECT_ID" }, { status: 400, headers: HEADERS })
  const deleted = await supabaseRest(`gh_productivity_projects?id=eq.${encodeURIComponent(id)}&owner_id=eq.${encodeURIComponent(result.auth.userId)}`, { method: "DELETE", headers: { Prefer: "return=minimal" } })
  if (!deleted.ok) return NextResponse.json({ ok: false, error: "PROJECT_DELETE_FAILED" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true }, { headers: HEADERS })
}
