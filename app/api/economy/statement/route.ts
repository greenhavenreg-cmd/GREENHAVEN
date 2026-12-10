import { NextResponse } from "next/server"
import { resolveAuthenticatedUser } from "@/lib/server/economy/auth"
import { checkDurableRateLimit, durableRateLimitCode, durableRateLimitStatus } from "@/lib/server/security/control-plane"
import { getFinancialStatement } from "@/lib/server/economy/financial-statements"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "private, no-store, no-cache, max-age=0", Pragma: "no-cache" }

export async function GET(request: Request) {
  const auth = await resolveAuthenticatedUser(request.headers)
  if (!auth) return NextResponse.json({ ok: false, error: "AUTH_REQUIRED" }, { status: 401, headers })
  const limited = await checkDurableRateLimit(`financial-statement:${auth.userId}`, 20, 60_000, { onUnavailable: "deny" })
  if (!limited.ok) return NextResponse.json({ ok: false, error: durableRateLimitCode(limited), retryAfterSec: limited.retryAfterSec }, { status: durableRateLimitStatus(limited), headers })
  const requested = Number(new URL(request.url).searchParams.get("limit") || 50)
  const limit = Number.isFinite(requested) ? Math.min(100, Math.max(1, Math.floor(requested))) : 50
  const result = await getFinancialStatement(auth.userId, limit)
  return NextResponse.json(result, { status: result.ok ? 200 : 400, headers })
}
