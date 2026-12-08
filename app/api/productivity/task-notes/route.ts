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
const clean = (value: unknown, max: number) => typeof value === "string" ? value.replace(/[\u0000-\u0008\u000B\u000C-\u001F\u007F]/g, "").trim().slice(0, max) : ""
async function gate(request: Request, write: boolean) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return { response: NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS }) }
  const rate = await checkDurableRateLimit(`productivity-task-notes-${write ? "write" : "read"}:${auth.userId}`, write ? 20 : 40, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return { response: NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS }) }
  if (!await hasPremiumServiceEntitlement(auth.userId, "productivity_workspace")) return { response: NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: HEADERS }) }
  if (!getServiceSupabaseConfig()) return { response: NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: HEADERS }) }
  return { auth }
}
async function ownsTask(taskId: string, ownerId: string) {
  const task = await supabaseRest<Array<{ id: string }>>(`gh_productivity_tasks?id=eq.${encodeURIComponent(taskId)}&owner_id=eq.${encodeURIComponent(ownerId)}&select=id&limit=1`)
  return task.ok && Boolean(task.data?.[0])
}
export async function GET(request: Request) {
  const result = await gate(request, false); if ("response" in result) return result.response
  const taskId = new URL(request.url).searchParams.get("taskId") || ""
  if (!UUID.test(taskId)) return NextResponse.json({ ok: false, error: "INVALID_TASK_ID" }, { status: 400, headers: HEADERS })
  if (!await ownsTask(taskId, result.auth.userId)) return NextResponse.json({ ok: false, error: "TASK_NOT_FOUND" }, { status: 404, headers: HEADERS })
  const rows = await supabaseRest<Array<Record<string, unknown>>>(`gh_productivity_task_notes?owner_id=eq.${encodeURIComponent(result.auth.userId)}&task_id=eq.${encodeURIComponent(taskId)}&select=id,body,created_at&order=created_at.desc&limit=50`, { maxResponseBytes: 128 * 1024 })
  if (!rows.ok || !Array.isArray(rows.data)) return NextResponse.json({ ok: false, error: "TASK_NOTES_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true, notes: rows.data }, { headers: HEADERS })
}
export async function POST(request: Request) {
  const result = await gate(request, true); if ("response" in result) return result.response
  const parsed = await readBoundedJson(request, 3 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: HEADERS })
  const taskId = clean(parsed.value.taskId, 40), body = clean(parsed.value.body, 2000)
  if (!UUID.test(taskId) || body.length < 1) return NextResponse.json({ ok: false, error: "INVALID_NOTE" }, { status: 400, headers: HEADERS })
  if (!await ownsTask(taskId, result.auth.userId)) return NextResponse.json({ ok: false, error: "TASK_NOT_FOUND" }, { status: 404, headers: HEADERS })
  const now = new Date().toISOString()
  const saved = await supabaseRest<Array<Record<string, unknown>>>("gh_productivity_task_notes?select=id,body,created_at", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify({ id: crypto.randomUUID(), owner_id: result.auth.userId, task_id: taskId, body, created_at: now }) })
  if (!saved.ok || !saved.data?.[0]) return NextResponse.json({ ok: false, error: "TASK_NOTE_SAVE_FAILED" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true, note: saved.data[0] }, { status: 201, headers: HEADERS })
}
