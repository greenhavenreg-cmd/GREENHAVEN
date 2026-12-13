import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { getServiceSupabaseConfig, supabaseRest } from "@/lib/server/supabase/rest-client"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { isDurableMediaUrl } from "@/lib/media/durable-url"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const HEADERS = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization", "X-Content-Type-Options": "nosniff" }
const DRAFT_ID = /^draft-[A-Za-z0-9_-]{6,100}$/
const clean = (value: unknown, max: number) => typeof value === "string" ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, max) : ""
type DraftPayload = { content: string; images: string[]; video: string | null; pdf: string | null; pdfName: string | null; visibility: string; communityId: string | null; communityName: string | null; hashtags: string[]; mentions: string[]; createdAt: number; lastEditedAt: number }

function normalizeDraft(raw: Record<string, unknown>): { id: string; payload: DraftPayload } | null {
  const id = clean(raw.id, 110)
  if (!DRAFT_ID.test(id)) return null
  const images = Array.isArray(raw.images) ? raw.images.filter((v): v is string => typeof v === "string" && isDurableMediaUrl(v)).slice(0, 10) : []
  const video = typeof raw.video === "string" && isDurableMediaUrl(raw.video) ? raw.video : null
  const pdf = typeof raw.pdf === "string" && isDurableMediaUrl(raw.pdf) ? raw.pdf : null
  const visibility = ["public", "followers", "mutuals", "private"].includes(String(raw.visibility)) ? String(raw.visibility) : "public"
  const now = Date.now()
  return { id, payload: {
    content: clean(raw.content, 5000), images, video, pdf, pdfName: clean(raw.pdfName, 200) || null,
    visibility, communityId: clean(raw.communityId, 120) || null, communityName: clean(raw.communityName, 120) || null,
    hashtags: Array.isArray(raw.hashtags) ? raw.hashtags.filter((v): v is string => typeof v === "string").map(v => clean(v, 80)).filter(Boolean).slice(0, 30) : [],
    mentions: Array.isArray(raw.mentions) ? raw.mentions.filter((v): v is string => typeof v === "string").map(v => clean(v, 80)).filter(Boolean).slice(0, 30) : [],
    createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : now,
    lastEditedAt: Number.isFinite(Number(raw.lastEditedAt)) ? Number(raw.lastEditedAt) : now,
  } }
}

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS })
  const rate = await checkDurableRateLimit(`creator-cloud-drafts-read:${auth.userId}`, 30, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS })
  if (!getServiceSupabaseConfig()) return NextResponse.json({ ok: false, error: "CLOUD_DRAFTS_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const result = await supabaseRest<Array<{ draft_id: string; payload: DraftPayload; created_at: string; updated_at: string }>>(`gh_creator_cloud_drafts?owner_id=eq.${encodeURIComponent(auth.userId)}&select=draft_id,payload,created_at,updated_at&order=updated_at.desc&limit=20`, { maxResponseBytes: 2 * 1024 * 1024 })
  if (!result.ok || !Array.isArray(result.data)) return NextResponse.json({ ok: false, error: "CLOUD_DRAFTS_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true, durable: true, drafts: result.data.map(row => ({ id: row.draft_id, ...row.payload, createdAt: row.payload?.createdAt, lastEditedAt: row.payload?.lastEditedAt, updatedAt: row.updated_at })) }, { headers: HEADERS })
}

export async function POST(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS })
  const rate = await checkDurableRateLimit(`creator-cloud-drafts-write:${auth.userId}`, 60, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS })
  if (!getServiceSupabaseConfig()) return NextResponse.json({ ok: false, error: "CLOUD_DRAFTS_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const parsed = await readBoundedJson(request, 64 * 1024)
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers: HEADERS })
  const normalized = normalizeDraft(parsed.value)
  if (!normalized) return NextResponse.json({ ok: false, error: "INVALID_DRAFT_ID" }, { status: 400, headers: HEADERS })
  const result = await supabaseRest("gh_creator_cloud_drafts?on_conflict=owner_id,draft_id", {
    method: "POST", headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ owner_id: auth.userId, draft_id: normalized.id, payload: normalized.payload, updated_at: new Date().toISOString() }),
  })
  if (!result.ok) return NextResponse.json({ ok: false, error: "CLOUD_DRAFT_SAVE_FAILED" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true, durable: true, id: normalized.id, lastEditedAt: normalized.payload.lastEditedAt }, { headers: HEADERS })
}

export async function DELETE(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS })
  const rate = await checkDurableRateLimit(`creator-cloud-drafts-delete:${auth.userId}`, 30, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS })
  if (!getServiceSupabaseConfig()) return NextResponse.json({ ok: false, error: "CLOUD_DRAFTS_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  const id = new URL(request.url).searchParams.get("id") || ""
  if (!DRAFT_ID.test(id)) return NextResponse.json({ ok: false, error: "INVALID_DRAFT_ID" }, { status: 400, headers: HEADERS })
  const result = await supabaseRest(`gh_creator_cloud_drafts?owner_id=eq.${encodeURIComponent(auth.userId)}&draft_id=eq.${encodeURIComponent(id)}`, { method: "DELETE", headers: { Prefer: "return=minimal" } })
  if (!result.ok) return NextResponse.json({ ok: false, error: "CLOUD_DRAFT_DELETE_FAILED" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true, durable: true }, { headers: HEADERS })
}
