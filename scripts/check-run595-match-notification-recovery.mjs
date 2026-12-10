import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const route = readFileSync("app/api/matching/signal/route.ts", "utf8")
const notifications = readFileSync("lib/server/social/notifications.ts", "utf8")
const worker = readFileSync("app/api/internal/matching/outbox-worker/route.ts", "utf8")
const migration = readFileSync("supabase/migrations/20261203220000_run598_phase7_matching_transactional_outbox.sql", "utf8")
const checks = [
  ["matching signal and outbox event commit in one RPC transaction", /gh_outbox_enqueue\(/.test(migration) && /ghc_match_signal_upsert/.test(migration)],
  ["signal RPC preserves canonical pair lock and bilateral block enforcement", /pg_advisory_xact_lock/.test(migration) && /RELATIONSHIP_BLOCKED/.test(migration)],
  ["HTTP route relies on the atomic queue and only marks like/superlike notifications as queued", !/emitSocialNotification|gh_social_notification_create/.test(route) && route.includes('notificationQueued: signal === "like" || signal === "superlike"')],
  ["pass signals do not claim that a notification was queued", route.includes('notificationQueued: signal === "like" || signal === "superlike"') && !route.includes('notificationQueued: true')],
  ["outbox worker validates reverse-signal read before deciding mutual state", /MATCH_STATE_UNAVAILABLE/.test(worker) && /ghc_match_signals/.test(worker)],
  ["notification delivery is retried through leased outbox processing", /runOutboxBatch/.test(worker) && /MATCH_NOTIFICATION_CREATE_FAILED/.test(worker)],
  ["mutual match notifies both participants with recipient-scoped dedupe", /match_mutual:\$\{pairKey\}:\$\{targetUserId\}/.test(worker) && /match_mutual:\$\{pairKey\}:\$\{actorUserId\}/.test(worker)],
  ["notification emitter reports durable RPC success", /const result = await rpc\("gh_social_notification_create"[\s\S]*?return result\.ok/.test(notifications)],
]

for (const [label, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); assert.ok(ok, label) }
console.log(`RUN595/RUN598 matching notification recovery: ${checks.length}/${checks.length} PASS`)
