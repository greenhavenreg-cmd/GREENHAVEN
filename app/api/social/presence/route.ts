import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { readBoundedJson } from "@/lib/server/http/read-bounded-json"
import { getPublicPresenceSnapshots } from "@/lib/server/messaging/message-store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const noStore = { "Cache-Control": "no-store" }

export async function POST(request: Request) {
  try {
    const auth = await resolveAuthenticatedUser(request.headers)
    if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: noStore })
    const rate = await checkDurableRateLimit(`social-presence-read:${auth.userId}`, 60, 60_000, { onUnavailable: "deny" })
    if (!rate.ok) return NextResponse.json(
      { ok: false, error: durableRateLimitCode(rate), retryAfterSec: rate.retryAfterSec },
      { status: durableRateLimitStatus(rate), headers: { ...noStore, "Retry-After": String(rate.retryAfterSec) } },
    )
    const parsed = await readBoundedJson(request, 8 * 1024)
    if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: parsed.error === "REQUEST_TOO_LARGE" ? 413 : 400, headers: noStore })
    const raw = parsed.value.userIds
    if (!Array.isArray(raw) || raw.length > 50 || raw.some((id) => typeof id !== "string" || !id.trim() || id.length > 180 || /[\u0000-\u001f\u007f]/.test(id))) {
      return NextResponse.json({ ok: false, error: "INVALID_USER_IDS" }, { status: 400, headers: noStore })
    }
    const presence = await getPublicPresenceSnapshots(auth.userId, raw)
    return NextResponse.json({ ok: true, presence }, { headers: noStore })
  } catch (error) {
    console.error("[social/presence]", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ ok: false, error: "PRESENCE_UNAVAILABLE" }, { status: 503, headers: noStore })
  }
}
