import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { socialDbConfigured, socialRpc } from "@/lib/server/social/rpc"
import { enforceOperatorMutationRateLimit } from "@/lib/server/security/operator-rate-limit"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function authorized(request: Request): boolean {
  const expected = process.env.GHC_CREATOR_PUBLISH_CRON_SECRET || ""
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || ""
  if (expected.length < 32 || supplied.length !== expected.length) return false
  try { return timingSafeEqual(Buffer.from(supplied), Buffer.from(expected)) } catch { return false }
}

export async function POST(request: Request) {
  if (!authorized(request)) return NextResponse.json({ ok: false, error: "CRON_AUTH_REQUIRED" }, { status: 401, headers: { "Cache-Control": "no-store" } })
  const limited = await enforceOperatorMutationRateLimit("creator-publishing-dispatch", 12, 60_000)
  if (limited) return limited
  if (!socialDbConfigured()) return NextResponse.json({ ok: false, error: "DATABASE_UNAVAILABLE" }, { status: 503 })
  const claim = await socialRpc("gh_creator_claim_due_posts", { p_limit: 10, p_lease_seconds: 120 })
  if (!claim.ok || !Array.isArray(claim.data)) return NextResponse.json({ ok: false, error: "SCHEDULE_CLAIM_UNAVAILABLE" }, { status: 503 })
  let published = 0, retried = 0, failed = 0
  for (const raw of claim.data) {
    const job = raw && typeof raw === "object" ? raw as Record<string, unknown> : {}
    const id = String(job.id || ""), leaseToken = String(job.lease_token || "")
    const payload = job.payload && typeof job.payload === "object" ? job.payload as Record<string, unknown> : null
    if (!id || !leaseToken || !payload || String(payload.authorId || "") !== String(job.owner_id || "") || String(payload.id || "") !== String(job.post_id || "")) {
      if (id && leaseToken) await socialRpc("gh_creator_finish_scheduled_post", { p_id: id, p_lease_token: leaseToken, p_success: false, p_error_code: "INVALID_JOB_PAYLOAD" })
      failed++
      continue
    }
    const created = await socialRpc("gh_post_create", { p_row: payload })
    const result = created.ok ? created.data as Record<string, unknown> : null
    const success = result?.ok === true
    if (success) {
      const finish = await socialRpc("gh_creator_finish_scheduled_post", { p_id: id, p_lease_token: leaseToken, p_success: true, p_error_code: null })
      if (finish.ok && (finish.data as Record<string, unknown>)?.ok === true) {
        published++
        const visibility = String(payload.visibility || "public")
        if (!payload.communityId && visibility !== "private") {
          await socialRpc("gh_social_notify_post_followers", {
            p_author_id: String(job.owner_id), p_post_id: String(job.post_id),
            p_body: String(payload.content || (Array.isArray(payload.images) && payload.images.length ? "Shared a photo" : payload.video ? "Shared a video" : "Shared a post")).slice(0, 180),
            p_dedupe_key: `post_created:${String(job.post_id)}`, p_visibility: visibility,
          })
        }
      } else { retried++ }
    } else {
      const errorCode = String(result?.error || created.error || "PUBLISH_FAILED").replace(/[^A-Z0-9_]/gi, "_").slice(0, 80)
      const finish = await socialRpc("gh_creator_finish_scheduled_post", { p_id: id, p_lease_token: leaseToken, p_success: false, p_error_code: errorCode })
      const status = (finish.data as Record<string, unknown> | null)?.status
      if (status === "failed") failed++
      else retried++
    }
  }
  return NextResponse.json({ ok: true, claimed: claim.data.length, published, retried, failed }, { headers: { "Cache-Control": "no-store" } })
}
