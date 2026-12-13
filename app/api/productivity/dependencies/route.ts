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
const clean = (v: unknown) => typeof v === "string" ? v.trim().slice(0, 40) : ""
async function gate(request: Request, write: boolean) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return { response: NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS }) }
  const rate = await checkDurableRateLimit(`productivity-dependency-${write ? "write" : "read"}:${auth.userId}`, write ? 20 : 60, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return { response: NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS }) }
  if (!await hasPremiumServiceEntitlement(auth.userId, "productivity_workspace")) return { response: NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: HEADERS }) }
  if (!getServiceSupabaseConfig()) return { response: NextResponse.json({ ok: false, error: "PRODUCTIVITY_UNAVAILABLE" }, { status: 503, headers: HEADERS }) }
  return { auth }
}
async function ownedTask(id: string, ownerId: string) {
  const r = await supabaseRest<Array<{ id: string; title: string; status: string }>>(`gh_productivity_tasks?id=eq.${encodeURIComponent(id)}&owner_id=eq.${encodeURIComponent(ownerId)}&select=id,title,status&limit=1`)
  return r.ok ? r.data?.[0] ?? null : null
}
export async function GET(request: Request) {
  const g = await gate(request, false); if ("response" in g) return g.response
  const taskId = new URL(request.url).searchParams.get("taskId") || ""
  if (!UUID.test(taskId)) return NextResponse.json({ ok: false, error: "INVALID_TASK_ID" }, { status: 400, headers: HEADERS })
  if (!await ownedTask(taskId, g.auth.userId)) return NextResponse.json({ ok: false, error: "TASK_NOT_FOUND" }, { status: 404, headers: HEADERS })
  const rows = await supabaseRest<Array<{ id: string; task_id: string; depends_on_task_id: string; created_at: string }>>(`gh_productivity_task_dependencies?owner_id=eq.${encodeURIComponent(g.auth.userId)}&task_id=eq.${encodeURIComponent(taskId)}&select=id,task_id,depends_on_task_id,created_at&order=created_at.asc&limit=100`)
  if (!rows.ok || !Array.isArray(rows.data)) return NextResponse.json({ ok: false, error: "DEPENDENCIES_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const ids = rows.data.map(x => x.depends_on_task_id)
  const tasks = ids.length ? await supabaseRest<Array<{ id: string; title: string; status: string }>>(`gh_productivity_tasks?owner_id=eq.${encodeURIComponent(g.auth.userId)}&id=in.(${ids.map(encodeURIComponent).join(",")})&select=id,title,status&limit=100`) : { ok: true, data: [] as Array<{ id: string; title: string; status: string }> }
  if (!tasks.ok || !Array.isArray(tasks.data)) return NextResponse.json({ ok: false, error: "DEPENDENCIES_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const byId = new Map(tasks.data.map(x => [x.id, x]))
  return NextResponse.json({ ok: true, dependencies: rows.data.map(x => ({ ...x, task: byId.get(x.depends_on_task_id) ?? null })) }, { headers: HEADERS })
}
export async function POST(request: Request) {
  const g = await gate(request, true); if ("response" in g) return g.response
  const parsed = await readBoundedJson(request, 2048)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: "INVALID_BODY" }, { status: 400, headers: HEADERS })
  const taskId = clean(parsed.value.taskId), dependsOnTaskId = clean(parsed.value.dependsOnTaskId)
  if (!UUID.test(taskId) || !UUID.test(dependsOnTaskId) || taskId === dependsOnTaskId) return NextResponse.json({ ok: false, error: "INVALID_DEPENDENCY" }, { status: 400, headers: HEADERS })
  const [task, prerequisite] = await Promise.all([ownedTask(taskId, g.auth.userId), ownedTask(dependsOnTaskId, g.auth.userId)])
  if (!task || !prerequisite) return NextResponse.json({ ok: false, error: "TASK_NOT_FOUND" }, { status: 404, headers: HEADERS })
  const all = await supabaseRest<Array<{ task_id: string; depends_on_task_id: string }>>(`gh_productivity_task_dependencies?owner_id=eq.${encodeURIComponent(g.auth.userId)}&select=task_id,depends_on_task_id&limit=5000`, { maxResponseBytes: 512 * 1024 })
  if (!all.ok || !Array.isArray(all.data)) return NextResponse.json({ ok: false, error: "DEPENDENCIES_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const graph = new Map<string, string[]>()
  for (const edge of all.data) graph.set(edge.task_id, [...(graph.get(edge.task_id) ?? []), edge.depends_on_task_id])
  // Adding A -> B is invalid if B already reaches A. Bound traversal to the owner's task graph.
  const stack = [dependsOnTaskId], seen = new Set<string>()
  while (stack.length) { const node = stack.pop()!; if (node === taskId) return NextResponse.json({ ok: false, error: "DEPENDENCY_CYCLE" }, { status: 409, headers: HEADERS }); if (seen.has(node)) continue; seen.add(node); if (seen.size > 5000) return NextResponse.json({ ok: false, error: "DEPENDENCY_GRAPH_TOO_LARGE" }, { status: 409, headers: HEADERS }); stack.push(...(graph.get(node) ?? [])) }
  const saved = await supabaseRest<Array<Record<string, unknown>>>("gh_productivity_task_dependencies?select=id,task_id,depends_on_task_id,created_at", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=representation,resolution=ignore-duplicates" }, body: JSON.stringify({ id: crypto.randomUUID(), owner_id: g.auth.userId, task_id: taskId, depends_on_task_id: dependsOnTaskId, created_at: new Date().toISOString() }) })
  if (!saved.ok) return NextResponse.json({ ok: false, error: "DEPENDENCY_SAVE_FAILED" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true, dependency: saved.data?.[0] ?? null, alreadyExists: !saved.data?.[0] }, { status: saved.data?.[0] ? 201 : 200, headers: HEADERS })
}
export async function DELETE(request: Request) {
  const g = await gate(request, true); if ("response" in g) return g.response
  const url = new URL(request.url), id = url.searchParams.get("id") || "", taskId = url.searchParams.get("taskId") || ""
  if (!UUID.test(id) || !UUID.test(taskId)) return NextResponse.json({ ok: false, error: "INVALID_DEPENDENCY_ID" }, { status: 400, headers: HEADERS })
  if (!await ownedTask(taskId, g.auth.userId)) return NextResponse.json({ ok: false, error: "TASK_NOT_FOUND" }, { status: 404, headers: HEADERS })
  const deleted = await supabaseRest(`gh_productivity_task_dependencies?id=eq.${encodeURIComponent(id)}&task_id=eq.${encodeURIComponent(taskId)}&owner_id=eq.${encodeURIComponent(g.auth.userId)}`, { method: "DELETE", headers: { Prefer: "return=minimal" } })
  if (!deleted.ok) return NextResponse.json({ ok: false, error: "DEPENDENCY_DELETE_FAILED" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true }, { headers: HEADERS })
}
