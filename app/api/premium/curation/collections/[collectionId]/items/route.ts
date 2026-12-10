import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { supabaseRest } from "@/lib/server/supabase/rest-client"
import { resolveUnifiedEntitlements } from "@/lib/server/membership/unified-entitlement-resolver"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const H = { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" }
export async function POST(request: Request, ctx: { params: Promise<{ collectionId: string }> }) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: H })
  const access = await resolveUnifiedEntitlements(auth.userId)
  if (!access.ok || access.premium.status === "unavailable") return NextResponse.json({ ok: false, error: "PREMIUM_ACCESS_UNAVAILABLE" }, { status: 503, headers: H })
  if (!access.premium.active || !access.premium.entitlements.includes("curation_collections")) return NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: H })
  const limited = await enforceUserMutationRateLimit(auth.userId, "premium/curation/collection-items:POST", 30, 60_000, { failClosed: true })
  if (limited) return limited
  const { collectionId } = await ctx.params
  if (!/^[0-9a-f-]{36}$/i.test(collectionId)) return NextResponse.json({ ok: false, error: "INVALID_COLLECTION_ID" }, { status: 400, headers: H })
  const body = await readBoundedJson(request, 4096)
  if (!body.ok) return NextResponse.json({ ok: false, error: body.error }, { status: 400, headers: H })
  const postId = String(body.value.postId || "").trim()
  const note = String(body.value.note || "").trim().slice(0, 240)
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(postId)) return NextResponse.json({ ok: false, error: "INVALID_POST_ID" }, { status: 400, headers: H })
  const ownerQuery = new URLSearchParams({ select: "id", id: `eq.${collectionId}`, user_id: `eq.${auth.userId}`, limit: "1" })
  const owner = await supabaseRest<Array<{ id: string }>>(`premium_curation_collections?${ownerQuery}`, { timeoutMs: 8000 })
  if (!owner.ok) return NextResponse.json({ ok: false, error: "CURATION_STORE_UNAVAILABLE" }, { status: 503, headers: H })
  if (!owner.data?.length) return NextResponse.json({ ok: false, error: "COLLECTION_NOT_FOUND" }, { status: 404, headers: H })
  const insert = await supabaseRest<Array<Record<string, unknown>>>("premium_curation_collection_items?select=id,collection_id,post_id,note,created_at", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ collection_id: collectionId, post_id: postId, note: note || null }), timeoutMs: 9000 })
  if (!insert.ok || !insert.data?.[0]) return NextResponse.json({ ok: false, error: insert.status === 409 ? "POST_ALREADY_SAVED" : "CURATION_ITEM_SAVE_FAILED" }, { status: insert.status === 409 ? 409 : 503, headers: H })
  return NextResponse.json({ ok: true, item: insert.data[0] }, { status: 201, headers: H })
}
export async function DELETE(request: Request, ctx: { params: Promise<{ collectionId: string }> }) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: H })
  const access = await resolveUnifiedEntitlements(auth.userId)
  if (!access.ok || access.premium.status === "unavailable") return NextResponse.json({ ok: false, error: "PREMIUM_ACCESS_UNAVAILABLE" }, { status: 503, headers: H })
  if (!access.premium.active || !access.premium.entitlements.includes("curation_collections")) return NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: H })
  const limited = await enforceUserMutationRateLimit(auth.userId, "premium/curation/collection-items:DELETE", 30, 60_000, { failClosed: true })
  if (limited) return limited
  const { collectionId } = await ctx.params
  const postId = new URL(request.url).searchParams.get("postId") || ""
  if (!/^[0-9a-f-]{36}$/i.test(collectionId) || !/^[a-zA-Z0-9_-]{1,128}$/.test(postId)) return NextResponse.json({ ok: false, error: "INVALID_ID" }, { status: 400, headers: H })
  const ownerQuery = new URLSearchParams({ select: "id", id: `eq.${collectionId}`, user_id: `eq.${auth.userId}`, limit: "1" })
  const owner = await supabaseRest<Array<{ id: string }>>(`premium_curation_collections?${ownerQuery}`, { timeoutMs: 8000 })
  if (!owner.ok || !owner.data?.length) return NextResponse.json({ ok: false, error: "COLLECTION_NOT_FOUND" }, { status: owner.ok ? 404 : 503, headers: H })
  const q = new URLSearchParams({ collection_id: `eq.${collectionId}`, post_id: `eq.${postId}` })
  const del = await supabaseRest(`premium_curation_collection_items?${q}`, { method: "DELETE", timeoutMs: 8000 })
  if (!del.ok) return NextResponse.json({ ok: false, error: "CURATION_ITEM_DELETE_FAILED" }, { status: 503, headers: H })
  return NextResponse.json({ ok: true }, { headers: H })
}
