import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { getOpenMindUsageSummary } from "@/lib/server/openmind/usage-ledger"
import { hasPremiumServiceEntitlement } from "@/lib/server/membership/premium-entitlement"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const HEADERS = { "Cache-Control": "private, no-store", Vary: "Cookie, Authorization" }
export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers: HEADERS })
  const rate = await checkDurableRateLimit(`openmind-usage:${auth.userId}`, 30, 60_000, { onUnavailable: "deny" })
  if (!rate.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(rate) }, { status: durableRateLimitStatus(rate), headers: HEADERS })
  if (!await hasPremiumServiceEntitlement(auth.userId, "openmind_ai_assistant")) return NextResponse.json({ ok: false, error: "PREMIUM_REQUIRED" }, { status: 403, headers: HEADERS })
  const usage = await getOpenMindUsageSummary(auth.userId)
  if (!usage) return NextResponse.json({ ok: false, error: "OPENMIND_USAGE_LEDGER_UNAVAILABLE" }, { status: 503, headers: HEADERS })
  return NextResponse.json({ ok: true, usage, generationEnabled: false, notice: "AI generation is not enabled until a provider is configured and verified." }, { headers: HEADERS })
}
