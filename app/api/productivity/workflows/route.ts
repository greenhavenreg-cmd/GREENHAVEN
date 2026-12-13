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
async function gate(request: Request, action: "read" | "write") {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return { response: NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS }) }
  const rate = await checkDurableRateLimit(`productivity-workflow-${action}:${auth.userId}`, action === "read" ? 45 : 20, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return { response: NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS }) }
  if (!await hasPremiumServiceEntitlement(auth.userId, "productivity_workspace")) return { response: NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: HEADERS }) }
  if (!getServiceSupabaseConfig()) return { response: NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: HEADERS }) }
  return { auth }
}
function normalizeSteps(value: unknown) {
  if (!Array.isArray(value) || value.length > 12) return null
  const steps = value.map((item) => {
    const row = item && typeof item === "object" ? item as Record<string, unknown> : {}
    const title = clean(row.title, 100), detail = clean(row.detail, 400)
    if (title.length < 2) return null
    return { id: UUID.test(String(row.id || "")) ? String(row.id) : crypto.randomUUID(), title, detail, mode: "manual" as const }
  })
  return steps.some((step) => !step) ? null : steps
}
export async function GET(request: Request) {
  const result = await gate(request, "read"); if ("response" in result) return result.response
  const rows = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_workflows?owner_id=eq.${encodeURIComponent(result.auth.userId)}&select=id,name,description,steps,status,created_at,updated_at&order=updated_at.desc&limit=50`, { maxResponseBytes: 384 * 1024 })
  if (!rows.ok || !Array.isArray(rows.data)) return NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true, workflows: rows.data }, { headers: HEADERS })
}
export async function POST(request: Request) {
  const result = await gate(request, "write"); if ("response" in result) return result.response
  const parsed = await readBoundedJson(request, 12 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: HEADERS })
  const body = parsed.value, name = clean(body.name, 100), description = clean(body.description, 500), steps = normalizeSteps(body.steps)
  if (name.length < 2 || !steps || steps.length < 1) return NextResponse.json({ ok: false, error: "INVALID_WORKFLOW" }, { status: 400, headers: HEADERS })
  const now = new Date().toISOString(), id = crypto.randomUUID()
  const saved = await supabaseRest<Array<Record<string, unknown>>>("gh_productivity_workflows?select=id,name,description,steps,status,created_at,updated_at", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ id, owner_id: result.auth.userId, name, description, steps, status: "draft", created_at: now, updated_at: now }) })
  if (!saved.ok || !saved.data?.[0]) return NextResponse.json({ ok: false, error: "WORKFLOW_SAVE_FAILED" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true, workflow: saved.data[0] }, { status: 201, headers: HEADERS })
}
export async function PATCH(request: Request) {
  const result = await gate(request, "write"); if ("response" in result) return result.response
  const parsed = await readBoundedJson(request, 12 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: HEADERS })
  const body = parsed.value, id = clean(body.id, 40), patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "INVALID_WORKFLOW_ID" }, { status: 400, headers: HEADERS })
  if (body.name !== undefined) { const name = clean(body.name, 100); if (name.length < 2) return NextResponse.json({ ok: false, error: "INVALID_NAME" }, { status: 400, headers: HEADERS }); patch.name = name }
  if (body.description !== undefined) patch.description = clean(body.description, 500)
  if (body.steps !== undefined) { const steps = normalizeSteps(body.steps); if (!steps || !steps.length) return NextResponse.json({ ok: false, error: "INVALID_STEPS" }, { status: 400, headers: HEADERS }); patch.steps = steps }
  if (body.status !== undefined) { if (body.status !== "draft" && body.status !== "paused") return NextResponse.json({ ok: false, error: "INVALID_STATUS" }, { status: 400, headers: HEADERS }); patch.status = body.status }
  const saved = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_workflows?id=eq.${encodeURIComponent(id)}&owner_id=eq.${encodeURIComponent(result.auth.userId)}&select=id,name,description,steps,status,updated_at`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify(patch) })
  if (!saved.ok) return NextResponse.json({ ok: false, error: "WORKFLOW_UPDATE_FAILED" }, { status: 503, headers: HEADERS })
  if (!saved.data?.[0]) return NextResponse.json({ ok: false, error: "WORKFLOW_NOT_FOUND" }, { status: 404, headers: HEADERS })
  return NextResponse.json({ ok: true, workflow: saved.data[0] }, { headers: HEADERS })
}
export async function DELETE(request: Request) {
  const result = await gate(request, "write"); if ("response" in result) return result.response
  const id = new URL(request.url).searchParams.get("id") || ""
  if (!UUID.test(id)) return NextResponse.json({ ok: false, error: "INVALID_WORKFLOW_ID" }, { status: 400, headers: HEADERS })
  const deleted = await supabaseRest(`gh_productivity_workflows?id=eq.${encodeURIComponent(id)}&owner_id=eq.${encodeURIComponent(result.auth.userId)}`, { method: "DELETE", headers: { Prefer: "return=minimal" } })
  if (!deleted.ok) return NextResponse.json({ ok: false, error: "WORKFLOW_DELETE_FAILED" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true }, { headers: HEADERS })
}
