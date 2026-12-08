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
async function gate(request: Request, write = false) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return { response: NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS }) }
  const rate = await checkDurableRateLimit(`productivity-workflow-run-${write ? "write" : "read"}:${auth.userId}`, write ? 12 : 30, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return { response: NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS }) }
  if (!await hasPremiumServiceEntitlement(auth.userId, "productivity_workspace")) return { response: NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: HEADERS }) }
  if (!getServiceSupabaseConfig()) return { response: NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: HEADERS }) }
  return { auth }
}
export async function GET(request: Request) {
  const result = await gate(request); if ("response" in result) return result.response
  const rows = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_workflow_runs?owner_id=eq.${encodeURIComponent(result.auth.userId)}&select=id,workflow_id,workflow_name,status,request_key,completed_at,created_at&order=created_at.desc&limit=100`, { maxResponseBytes: 256 * 1024 })
  if (!rows.ok || !Array.isArray(rows.data)) return NextResponse.json({ ok: false, error: "WORKFLOW_RUNS_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true, runs: rows.data }, { headers: HEADERS })
}
export async function POST(request: Request) {
  const result = await gate(request, true); if ("response" in result) return result.response
  const parsed = await readBoundedJson(request, 2 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: HEADERS })
  const workflowId = clean(parsed.value.workflowId, 40), requestKey = clean(parsed.value.requestKey, 40)
  if (!UUID.test(workflowId) || !UUID.test(requestKey)) return NextResponse.json({ ok: false, error: "INVALID_RUN_REQUEST" }, { status: 400, headers: HEADERS })
  const workflow = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_workflows?id=eq.${encodeURIComponent(workflowId)}&owner_id=eq.${encodeURIComponent(result.auth.userId)}&select=id,name,status&limit=1`)
  if (!workflow.ok || !workflow.data?.[0]) return NextResponse.json({ ok: false, error: "WORKFLOW_NOT_FOUND" }, { status: 404, headers: HEADERS })
  if (workflow.data[0].status !== "draft") return NextResponse.json({ ok: false, error: "WORKFLOW_PAUSED" }, { status: 409, headers: HEADERS })
  const now = new Date().toISOString()
  const saved = await supabaseRest<Array<Record<string, unknown>>>("gh_productivity_workflow_runs?on_conflict=owner_id,request_key&select=id,workflow_id,workflow_name,status,request_key,completed_at,created_at", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "resolution=ignore-duplicates,return=representation" }, body: JSON.stringify({ id: crypto.randomUUID(), owner_id: result.auth.userId, workflow_id: workflowId, workflow_name: String(workflow.data[0].name), status: "manual_completed", request_key: requestKey, completed_at: now, created_at: now }) })
  if (!saved.ok) return NextResponse.json({ ok: false, error: "WORKFLOW_RUN_SAVE_FAILED" }, { status: 503, headers: HEADERS })
  if (saved.data?.[0]) return NextResponse.json({ ok: true, run: saved.data[0], duplicate: false }, { status: 201, headers: HEADERS })
  const existing = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_workflow_runs?owner_id=eq.${encodeURIComponent(result.auth.userId)}&request_key=eq.${encodeURIComponent(requestKey)}&select=id,workflow_id,workflow_name,status,request_key,completed_at,created_at&limit=1`)
  if (!existing.ok || !existing.data?.[0]) return NextResponse.json({ ok: false, error: "WORKFLOW_RUN_SAVE_FAILED" }, { status: 503, headers: HEADERS })
  if (existing.data[0].workflow_id !== workflowId) return NextResponse.json({ ok: false, error: "IDEMPOTENCY_KEY_REUSED" }, { status: 409, headers: HEADERS })
  return NextResponse.json({ ok: true, run: existing.data[0], duplicate: true }, { headers: HEADERS })
}
