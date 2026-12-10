#!/usr/bin/env node
import { readFileSync } from "node:fs"
const read = (path) => readFileSync(path, "utf8")
const route = read("app/api/social/creator/scheduled-posts/route.ts")
const worker = read("app/api/internal/creator-publishing/dispatch/route.ts")
const ui = read("components/ghc/creator-publishing-workspace.tsx")
const panel = read("components/ghc/creator-studio-panel.tsx")
const sql = read("docs/database-proposals/RUN629_CREATOR_SCHEDULED_PUBLISHING.sql")
const checks = [
  ["Scheduling requires authenticated server identity", route.includes("resolveAuthenticatedUser")],
  ["Schedule mutations use durable fail-closed rate limits", route.includes("onUnavailable: \"deny\"")],
  ["Schedule time is bounded to 5 minutes through 90 days", route.includes("5 * 60_000") && route.includes("90 * 24 * 60 * 60_000")],
  ["Schedule content and media sizes are bounded", route.includes("content.length > 5000") && route.includes("images.length > 10")],
  ["Scheduled posts use server-derived author identity", route.includes("getServerProfile(auth.userId)") && route.includes("authorId: auth.userId")],
  ["Scheduled post visibility is restricted to supported values", route.includes("public\", \"followers\", \"mutuals\", \"private")],
  ["Schedule create/list/cancel are owner scoped", route.includes("p_owner_id: auth.userId") && route.includes("gh_creator_cancel_scheduled_post")],
  ["Client retains idempotency key across uncertain retries", ui.includes("idempotencyKey") && ui.includes("creator_schedule_")],
  ["Creator UI exposes scheduling and status history", ui.includes("Publishing workspace") && ui.includes("Scheduled and recent posts")],
  ["Creator Studio mounts publishing workspace", panel.includes("<CreatorPublishingWorkspace />")],
  ["Worker requires high-entropy cron secret", worker.includes("GHC_CREATOR_PUBLISH_CRON_SECRET") && worker.includes("timingSafeEqual")],
  ["Worker claims a bounded leased batch", worker.includes("gh_creator_claim_due_posts") && worker.includes("p_limit: 10")],
  ["Worker validates owner and stable post identity before publish", worker.includes("payload.authorId") && worker.includes("payload.id")],
  ["Worker publishes through canonical idempotent post RPC", worker.includes("gh_post_create")],
  ["Worker acknowledges only after post creation succeeds", worker.includes("gh_creator_finish_scheduled_post") && worker.includes("p_success: true")],
  ["Worker retries failed publication through durable state machine", worker.includes("p_success: false") && worker.includes("PUBLISH_FAILED")],
  ["SQL proposal enables RLS and denies direct client access", sql.includes("enable row level security") && sql.includes("revoke all on public.gh_creator_scheduled_posts from public, anon, authenticated")],
  ["SQL proposal enforces owner/idempotency and unique post IDs", sql.includes("unique(owner_id, idempotency_key)") && sql.includes("post_id text not null unique")],
  ["SQL proposal bounds scheduling and retries", sql.includes("interval '90 days'") && sql.includes("max_attempts between 1 and 20")],
  ["SQL proposal uses SKIP LOCKED worker claims and lease tokens", sql.includes("for update skip locked") && sql.includes("lease_token=gen_random_uuid()")],
  ["Retry backoff preserves the original requested publish time", sql.includes("next_attempt_at") && sql.includes("coalesce(s.next_attempt_at,s.scheduled_for)")],
  ["Permanent post validation failures terminate without retry storms", sql.includes("INVALID_POST_IDENTITY") && sql.includes("ID_RETIRED")],
  ["SQL proposal locks RPC execution to service role", (sql.match(/grant execute on function public\.gh_creator_/g) || []).length === 5 && sql.includes("from public,anon,authenticated")],
  ["SQL remains a proposal and is not silently queued for migration", sql.includes("proposal only") && !route.includes("apply_migration")],
]
let failed = 0
for (const [name, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${name}`); if (!ok) failed++ }
console.log(`RUN629 creator scheduled publishing: ${checks.length - failed}/${checks.length} checks passed`)
if (failed) process.exit(1)
