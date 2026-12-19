#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => readFileSync(resolve(root, p), 'utf8')
const pkg = JSON.parse(read('package.json'))
const migration = read('supabase/migrations/20261207110000_run641_messaging_scheduler_expiry.sql')
const schedule = read('app/api/messaging/conversations/[conversationId]/scheduled/route.ts')
const expiry = read('app/api/messaging/conversations/[conversationId]/expiry/route.ts')
const worker = read('app/api/internal/messaging/worker/route.ts')
const store = read('lib/server/messaging/message-store.ts')
const screen = read('components/ghc/message-screen.tsx')
const messagingContext = read('contexts/ghc-context.tsx')
const startConversation = messagingContext.slice(messagingContext.indexOf("const startConversation = useCallback"), messagingContext.indexOf("const acceptMatch = useCallback"))
const calls = read('app/api/messaging/calls/route.ts')
const security = read('docs/RUN641-MESSAGING-LIFECYCLE-AND-SECURITY-2026-12-07.md')
const crypto = read('docs/RUN641-ENCRYPTION-AND-GROUP-CALL-ARCHITECTURE.md')
const checks = [
  ['release version remains semver-aligned', /^0\.338\.\d+$/.test(pkg.version)],
  ['migration creates durable schedule queue', migration.includes('CREATE TABLE IF NOT EXISTS public.gh_scheduled_messages')],
  ['schedule request is idempotent and actor-scoped', migration.includes('uq_gh_scheduled_messages_request') && migration.includes('p_actor_id')],
  ['schedule range is bounded to 30 days', migration.includes("p_scheduled_at > now() + interval '30 days'")],
  ['worker claims with SKIP LOCKED and bounded batch', migration.includes('FOR UPDATE SKIP LOCKED') && migration.includes('LEAST(GREATEST(COALESCE(p_batch_size,20),1),50)')],
  ['worker lease is token and expiry fenced', migration.includes('lease_token') && migration.includes('lease_expires_at<=now()')],
  ['delivery retries are bounded', migration.includes('v.attempts>=8')],
  ['expiry policy is bounded from one hour to 30 days', migration.includes('retention_seconds BETWEEN 3600 AND 2592000')],
  ['expiry redacts body and attachment metadata', migration.includes("body='',status='deleted'") && migration.includes("meta=jsonb_build_object('expired',true)")],
  ['schedule route authenticates actor from session', schedule.includes('resolveAuthenticatedUser') && schedule.includes('p_actor_id: auth.userId')],
  ['schedule route is feature gated', schedule.includes('GH_MESSAGING_SCHEDULED_ENABLED')],
  ['schedule route supports listing and cancellation', schedule.includes('gh_messaging_schedule_list') && schedule.includes('gh_messaging_schedule_cancel')],
  ['expiry route is feature gated and actor-scoped', expiry.includes('GH_MESSAGING_EXPIRY_ENABLED') && expiry.includes('p_actor_id: auth.userId')],
  ['worker uses constant-time secret comparison', worker.includes('timingSafeEqual') && worker.includes('GH_MESSAGING_WORKER_SECRET')],
  ['worker uses canonical appendMessage delivery path', worker.includes('appendMessage({') && worker.includes('clientMessageId: `scheduled_${id}`')],
  ['worker notification fan-out is idempotently retried', worker.includes('gh_social_notify_message_members')],
  ['expiry worker only runs when explicitly enabled', worker.includes('GH_MESSAGING_EXPIRY_ENABLED === "true"')],
  ['message store stamps expiry only behind feature gate', store.includes('GH_MESSAGING_EXPIRY_ENABLED === "true"') && store.includes('expires_at: expiresAt')],
  ['composer exposes scheduled message controls', screen.includes('Schedule message') && screen.includes('scheduleMessage') && screen.includes('scheduledItems') && screen.includes('cancelScheduledMessage')],
  ['conversation details expose expiry controls', screen.includes('Disappearing messages') && screen.includes('saveExpiryPolicy') && screen.includes('expiryFeatureAvailable')],
  ['online direct-message reuse resolves the durable server thread before checking local conversations', startConversation.indexOf('apiCreateDirectConversation(userId)') >= 0 && startConversation.indexOf('apiCreateDirectConversation(userId)') < startConversation.indexOf('const existingConv = state.conversations.find')],
  ['reused local direct messages are reconciled to the canonical server conversation ID', startConversation.includes('id: durableId || existingConv.id') && startConversation.includes('focusedConversation.id')],
  ['direct call membership remains exactly two', calls.includes('ids.length !== 2')],
  ['group call implementation is not falsely claimed', security.includes('does not misrepresent group calls as available')],
  ['E2EE is not falsely claimed', security.includes('not end-to-end encrypted') && crypto.includes('Do not implement a home-grown ratchet')],
  ['conversation UI discloses current encryption limitations', screen.includes('End-to-end encryption is not enabled yet') && screen.includes('Group voice and video calls are not available yet')],
  ['storage-object deletion limitation is explicit', security.toLowerCase().includes('delete media bytes from object storage')],
  ['multi-account concurrency acceptance matrix documented', security.includes('Two workers racing on the same due batch') && security.includes('Cancel-vs-claim race')],
  ['browser and mobile acceptance matrix documented', security.includes('Chrome desktop, Android Chrome, Pi Browser Android')],
  ['migration remains review-required', read('scripts/generate-migration-inventory.mjs').includes('20261207110000_run641_messaging_scheduler_expiry.sql')],
  ['worker and feature-gate activation prerequisites documented', security.includes('GH_MESSAGING_WORKER_SECRET') && security.includes('GH_MESSAGING_SCHEDULED_ENABLED=true')],
  ['rollback-scoped SQL acceptance harnesses are included', read('supabase/tests/run641_messaging_lifecycle_acceptance.sql').includes('RUN641_MISSING_SCHEDULE_TABLE') && read('supabase/tests/run641_messaging_lifecycle_transactional.sql').includes('RUN641_DUPLICATE_ACTIVE_LEASE')],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failed++ }
console.log(`RUN641 messaging lifecycle contract: ${checks.length - failed}/${checks.length}`)
if (failed) process.exit(1)
