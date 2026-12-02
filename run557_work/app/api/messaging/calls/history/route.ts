import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { socialRest } from "@/lib/server/social/rpc"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type CallRow = {
  id: string
  conversation_id: string
  caller_id: string
  callee_id: string
  media_kind: "audio" | "video"
  status: "declined" | "cancelled" | "ended" | "expired"
  created_at: string
  accepted_at?: string | null
  ended_at?: string | null
}
type ProfileRow = { gh_user_id: string; display_name?: string | null; photos?: unknown }

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: { "Cache-Control": "no-store" } })
  const limit = await checkDurableRateLimit(`call-history:${auth.userId}`, 30, 60_000, { onUnavailable: "deny" })
  if (!limit.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(limit) }, { status: durableRateLimitStatus(limit), headers: { "Cache-Control": "no-store", "Retry-After": String(limit.retryAfterSec) } })

  const peerFilter = new URL(request.url).searchParams.get("peer")?.trim().slice(0, 180) || ""
  const actor = encodeURIComponent(auth.userId)
  const calls = await socialRest<CallRow[]>(
    `gh_call_sessions?or=(caller_id.eq.${actor},callee_id.eq.${actor})&status=in.(declined,cancelled,ended,expired)&select=id,conversation_id,caller_id,callee_id,media_kind,status,created_at,accepted_at,ended_at&order=created_at.desc&limit=50`,
  )
  if (!calls.ok || !Array.isArray(calls.data)) return NextResponse.json({ ok: false, error: "CALL_HISTORY_UNAVAILABLE" }, { status: 503, headers: { "Cache-Control": "no-store" } })

  const rows = calls.data.filter((row) => row.caller_id === auth.userId || row.callee_id === auth.userId)
  const peerIds = [...new Set(rows.map((row) => row.caller_id === auth.userId ? row.callee_id : row.caller_id).filter(Boolean))]
  const profileQuery = peerIds.length
    ? socialRest<ProfileRow[]>(`gh_user_profiles?gh_user_id=in.(${peerIds.map(encodeURIComponent).join(",")})&select=gh_user_id,display_name,photos&limit=50`)
    : Promise.resolve({ ok: true, data: [] as ProfileRow[], status: 200 })
  const profiles = await profileQuery
  const profileMap = new Map<string, { name: string; photo: string | null }>((profiles.ok && Array.isArray(profiles.data) ? profiles.data : []).map((profile) => {
    const photos = Array.isArray(profile.photos) ? profile.photos : []
    const photo = photos.find((value): value is string => typeof value === "string" && value.startsWith("https://"))
    return [profile.gh_user_id, { name: profile.display_name || "GreenHaven member", photo: photo || null }] as const
  }))

  const history = rows.map((row) => {
    const incoming = row.callee_id === auth.userId
    const peerUserId = incoming ? row.caller_id : row.callee_id
    const profile = profileMap.get(peerUserId)
    const createdAt = Date.parse(row.created_at)
    const endedAt = Date.parse(row.ended_at || row.created_at)
    const acceptedAt = row.accepted_at ? Date.parse(row.accepted_at) : NaN
    const reason = row.status === "declined" ? "rejected" : row.status === "expired" ? "timeout" : row.status === "cancelled" ? "cancelled" : "remote_hangup"
    return {
      callId: row.id,
      peerUserId,
      peerName: profile?.name || "GreenHaven member",
      peerPhoto: profile?.photo || null,
      kind: row.media_kind === "video" ? "video" : "voice",
      direction: incoming ? "incoming" : "outgoing",
      endedAt: Number.isFinite(endedAt) ? endedAt : Date.now(),
      durationMs: Number.isFinite(acceptedAt) && Number.isFinite(endedAt) ? Math.max(0, endedAt - acceptedAt) : 0,
      reason,
    }
  }).filter((entry) => !peerFilter || entry.peerUserId === peerFilter)

  return NextResponse.json({ ok: true, history }, { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } })
}
