/**
 * Durable, fail-closed throttling for shared-key operator mutations.
 * Buckets are route-scoped and contain no operator secret or caller-controlled data.
 * A shared operator credential is not a human identity, so the limiter deliberately
 * protects the mutation surface as a whole rather than trusting caller actor labels.
 */
import { NextResponse } from "next/server"
import {
  checkDurableRateLimit,
  durableRateLimitCode,
  durableRateLimitStatus,
} from "@/lib/server/security/control-plane"

export async function enforceOperatorMutationRateLimit(
  bucket: string,
  limit = 20,
  windowMs = 60_000,
): Promise<NextResponse | null> {
  const normalized = String(bucket || "").trim()
  if (!/^[a-z0-9][a-z0-9-]{2,79}$/.test(normalized)) {
    return NextResponse.json(
      { ok: false, error: "OPERATOR_RATE_LIMIT_CONFIGURATION_INVALID" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    )
  }
  const result = await checkDurableRateLimit(`operator-mutation:${normalized}`, limit, windowMs, {
    onUnavailable: "deny",
  })
  if (result.ok) return null
  return NextResponse.json(
    { ok: false, error: durableRateLimitCode(result), retryAfterSec: result.retryAfterSec },
    {
      status: durableRateLimitStatus(result),
      headers: { "Cache-Control": "no-store", "Retry-After": String(result.retryAfterSec) },
    },
  )
}
