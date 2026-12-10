import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { enforceUserMutationRateLimit } from "@/lib/server/security/user-rate-limit"
import {supabaseRpc, isRestSuccess} from "@/lib/server/supabase/rest-client"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function privateHeaders() {
  return { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" }
}

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: privateHeaders() })
  const limited = await enforceUserMutationRateLimit(auth.userId, "marketplace/sellers/follow:GET", 90, 60_000, { failClosed: true })
  if (limited) return limited
  const url = new URL(request.url)
  const sellerId = String(url.searchParams.get("sellerId") || "").trim()
  if (!sellerId) {
    const raw = Number(url.searchParams.get("limit") || 50)
    const limit = Number.isFinite(raw) ? Math.min(100, Math.max(1, Math.floor(raw))) : 50
    const result = await supabaseRpc<Record<string, unknown>>("gh_marketplace_seller_following_list", { p_follower_id: auth.userId, p_limit: limit }, { timeoutMs: 8_000 })
    if (!isRestSuccess(result)) return NextResponse.json({ ok: false, error: "SELLER_FOLLOWS_UNAVAILABLE" }, { status: 503, headers: privateHeaders() })
    const payload = result.data
    if (payload?.ok !== true) return NextResponse.json({ ok: false, error: "SELLER_FOLLOWS_UNAVAILABLE" }, { status: 503, headers: privateHeaders() })
    return NextResponse.json({ ok: true, durable: true, following: Array.isArray(payload.following) ? payload.following : [] }, { headers: privateHeaders() })
  }
  if (sellerId.length > 160 || /[\u0000-\u001f\u007f]/.test(sellerId)) return NextResponse.json({ ok: false, error: "INVALID_SELLER_ID" }, { status: 400, headers: privateHeaders() })
  const result = await supabaseRpc<Record<string, unknown>>("gh_marketplace_seller_follow_status", { p_follower_id: auth.userId, p_seller_id: sellerId }, { timeoutMs: 8_000 })
  if (!isRestSuccess(result)) return NextResponse.json({ ok: false, error: "SELLER_FOLLOW_STATUS_UNAVAILABLE" }, { status: 503, headers: privateHeaders() })
  const payload = result.data
  if (payload?.ok !== true) return NextResponse.json({ ok: false, error: String(payload?.error || "SELLER_FOLLOW_STATUS_UNAVAILABLE") }, { status: payload?.error === "SELLER_NOT_FOUND" ? 404 : 503, headers: privateHeaders() })
  return NextResponse.json({ ok: true, durable: true, following: Boolean(payload.following), followerCount: Number(payload.followerCount) || 0, sellerId }, { headers: privateHeaders() })
}

async function setFollow(request: Request, follow: boolean) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: privateHeaders() })
  const limited = await enforceUserMutationRateLimit(auth.userId, "marketplace/sellers/follow:WRITE", 30, 60_000, { failClosed: true })
  if (limited) return limited
  const parsed = await readBoundedJson(request, 4 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers: privateHeaders() })
  const sellerId = String(parsed.value.sellerId || "").trim()
  if (!sellerId || sellerId.length > 160 || /[\u0000-\u001f\u007f]/.test(sellerId)) return NextResponse.json({ ok: false, error: "INVALID_SELLER_ID" }, { status: 400, headers: privateHeaders() })
  const result = await supabaseRpc<Record<string, unknown>>("gh_marketplace_seller_follow_set", { p_follower_id: auth.userId, p_seller_id: sellerId, p_follow: follow }, { timeoutMs: 8_000 })
  if (!isRestSuccess(result)) return NextResponse.json({ ok: false, error: "SELLER_FOLLOW_UPDATE_UNAVAILABLE" }, { status: 503, headers: privateHeaders() })
  const payload = result.data
  if (payload?.ok !== true) {
    const error = String(payload?.error || "SELLER_FOLLOW_UPDATE_UNAVAILABLE")
    return NextResponse.json({ ok: false, error }, { status: error === "SELLER_NOT_FOUND" ? 404 : error === "INVALID_INPUT" ? 400 : 503, headers: privateHeaders() })
  }
  return NextResponse.json({ ok: true, durable: true, following: Boolean(payload.following), followerCount: Number(payload.followerCount) || 0, sellerId }, { headers: privateHeaders() })
}

export async function POST(request: Request) { return setFollow(request, true) }
export async function DELETE(request: Request) { return setFollow(request, false) }
