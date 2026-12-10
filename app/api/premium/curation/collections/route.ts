import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { supabaseRest } from "@/lib/server/supabase/rest-client"
import { resolveUnifiedEntitlements } from "@/lib/server/membership/unified-entitlement-resolver"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const H = { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" }
const enabled = async (uid: string): Promise<boolean | null> => { const r = await resolveUnifiedEntitlements(uid); if (!r.ok || r.premium.status === "unavailable") return null; return r.premium.active && r.premium.entitlements.includes("curation_collections") }
export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: H })
  const access = await enabled(auth.userId)
  if (access === null) return NextResponse.json({ ok: false, error: "PREMIUM_ACCESS_UNAVAILABLE" }, { status: 503, headers: H })
  if (!access) return NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: H })
  const q = new URLSearchParams({ select: "id,title,description,created_at,updated_at", user_id: `eq.${auth.userId}`, order: "updated_at.desc", limit: "100" })
  const r = await supabaseRest<Array<Record<string, unknown>>>(`premium_curation_collections?${q}`, { timeoutMs: 9000, maxResponseBytes: 256 * 1024 })
  if (!r.ok) return NextResponse.json({ ok: false, error: "CURATION_STORE_UNAVAILABLE" }, { status: 503, headers: H })
  const ids = (r.data || []).map(x => String(x.id)).filter(Boolean)
  let items: Array<Record<string, unknown>> = []
  if (ids.length) {
    const iq = new URLSearchParams({ select: "id,collection_id,post_id,note,created_at", collection_id: `in.(${ids.join(",")})`, order: "created_at.desc", limit: "1000" })
    const ir = await supabaseRest<Array<Record<string, unknown>>>(`premium_curation_collection_items?${iq}`, { timeoutMs: 9000, maxResponseBytes: 512 * 1024 })
    if (!ir.ok) return NextResponse.json({ ok: false, error: "CURATION_ITEMS_UNAVAILABLE" }, { status: 503, headers: H })
    items = ir.data || []
  }
  return NextResponse.json({ ok: true, collections: (r.data || []).map(c => ({ ...c, items: items.filter(i => i.collection_id === c.id) })) }, { headers: H })
}
export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: H })
  const access = await enabled(auth.userId)
  if (access === null) return NextResponse.json({ ok: false, error: "PREMIUM_ACCESS_UNAVAILABLE" }, { status: 503, headers: H })
  if (!access) return NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: H })
  const limited = await enforceUserMutationRateLimit(auth.userId, "premium/curation/collections:POST", 8, 60_000, { failClosed: true })
  if (limited) return limited
  const body = await readBoundedJson(request, 4096)
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: 400, headers: H })
  const title = String(body.value.title || "").trim().slice(0, 80)
  const description = String(body.value.description || "").trim().slice(0, 240)
  if (title.length < 2) return NextResponse.json({ ok: false, error: "TITLE_TOO_SHORT" }, { status: 400, headers: H })
  const r = await supabaseRest<Array<Record<string, unknown>>>("premium_curation_collections?select=id,title,description,created_at,updated_at", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ user_id: auth.userId, title, description: description || null }), timeoutMs: 9000 })
  if (!r.ok || !r.data?.[0]) return NextResponse.json({ ok: false, error: "COLLECTION_CREATE_FAILED" }, { status: 503, headers: H })
  return NextResponse.json({ ok: true, collection: { ...r.data[0], items: [] } }, { status: 201, headers: H })
}
