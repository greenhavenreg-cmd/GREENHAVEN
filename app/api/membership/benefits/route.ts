import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { getMembershipBenefitSnapshot } from "@/lib/server/membership/benefit-snapshot"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const HEADERS = { "Cache-Control": "no-store, private", Vary: "Cookie, Authorization" }

/** Authenticated, server-authoritative benefit projection for destination features. */
export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status:  401, headers: HEADERS })
  const result = await getMembershipBenefitSnapshot(auth.userId)
  if (!result.ok) return NextResponse.json({ ok: false, error: result.error }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true, benefits: result.snapshot }, { headers: HEADERS })
}
