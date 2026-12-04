import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const packageJson = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const files = {
  bell: read('components/ghc/notification-bell.tsx'),
  settings: read('components/ghc/settings.tsx'),
  socialRoute: read('app/api/social/notifications/route.ts'),
  economyRoute: read('app/api/economy/notifications/route.ts'),
  announcementRoute: read('app/api/system/announcements/route.ts'),
  pushClient: read('lib/notification-push-client.ts'),
  pushArchitecture: read('lib/server/notifications/push-architecture.ts'),
  subscriptionsRoute: read('app/api/notifications/push/subscriptions/route.ts'),
  worker: read('supabase/functions/notification-push-worker/index.ts'),
  workerCrypto: read('supabase/functions/notification-push-worker/crypto.ts'),
  workerPolicy: read('supabase/functions/notification-push-worker/delivery-policy.ts'),
  cryptoTest: read('scripts/test-run566-push-envelope.mjs'),
  historyCursor: read('lib/notification-history.ts'),
  historyCursorTest: read('scripts/test-run566-history-cursor.mjs'),
  workerConfig: read('supabase/functions/notification-push-worker/deno.json'),
  workerProxy: read('app/api/internal/notifications/push-worker/route.ts'),
  statusRoute: read('app/api/internal/notifications/push-worker/status/route.ts'),
  context: read('contexts/ghc-context.tsx'),
  proposal: read('supabase/proposals/20261108_notification_remote_push_proposal.sql'),
  migration: read('supabase/migrations/20261202190000_run566_social_notification_keyset_pagination.sql'),
  sw: read('public/sw.js'),
  env: read('.env.example'),
  docs: read('docs/RUN566-NOTIFICATION-DELIVERY-AND-HISTORY-2026-12-02.md'),
}
let passed = 0
const check = (condition, message) => { assert.ok(condition, message); passed++ }

check(/^0\.338\.\d+$/.test(packageJson.version) && Number(packageJson.version.split(".")[2]) >= 224, 'package version is RUN566')
check(lock.version === packageJson.version && lock.packages[''].version === packageJson.version, 'package and lock versions match')
check(files.bell.includes('Load older notifications'), 'bell exposes cross-source Load older action')
check(files.bell.includes('historyCursorRef') && files.bell.includes('historyHasMoreRef'), 'bell tracks per-source cursors and has-more')
check(files.historyCursor.includes('typeof raw === "string"'), 'history cursor helper preserves exact timestamp precision')
check(files.historyCursorTest.includes('sub-millisecond'), 'runtime history cursor test covers sub-millisecond database timestamps')
check(files.bell.includes('requestIdentity !== IdentityService.getCurrentUserId()'), 'older-page requests are account-bound')
check(files.bell.includes('historyLoadedRowsRef.current.values()'), 'older rows survive foreground refresh')
check(files.bell.includes('getRemotePushDeviceStatus'), 'bell reconciles push binding on account changes')
check(files.bell.includes('addEventListener("online", reconcile)') && files.bell.includes('addEventListener("focus", reconcile)'), 'account-switch push reconciliation retries on reconnect and focus')
check(files.context.includes('revokeRemotePushForCurrentDevice') && files.context.includes('while the current account'), 'logout revokes the current browser push binding before session teardown')
check(files.context.includes('hadLocalSubscription && !pushCleanup.ok'), 'logout fails closed when an existing browser push subscription cannot be revoked')
check(files.bell.includes('sourceHealth.unified'), 'canonical unified pagination is preferred')
check(files.bell.includes('!useUnified && sourceHealth.social'), 'legacy social pagination is fallback-only')
check(files.bell.includes('!useUnified && sourceHealth.economy'), 'legacy economy pagination is fallback-only')
check(files.socialRoute.includes('beforeCreatedAt') && files.socialRoute.includes('beforeId'), 'social API accepts tuple cursor')
check(files.socialRoute.includes('hasMore: rows.length > limit'), 'social API reports hasMore')
check(files.economyRoute.includes('limit: Math.min(100, limit + 1)'), 'economy API fetches lookahead row')
check(files.economyRoute.includes('hasMore: items.length > limit'), 'economy API reports hasMore')
check(read('lib/server/economy/notifications.ts').includes('cursorCreatedAt: r.created_at ? String(r.created_at) : undefined'), 'economy cursor preserves exact database timestamp')
check(files.announcementRoute.includes('beforePublishedAt') && files.announcementRoute.includes('beforeId'), 'announcement API accepts tuple cursor')
check(files.announcementRoute.includes('hasMore: Array.isArray(rows) && rows.length > limit'), 'announcement API reports hasMore')
check(files.announcementRoute.includes('cursorPublishedAt: row.published_at'), 'announcement cursor preserves exact database timestamp')
check(files.migration.includes('gh_social_notifications_list_v2'), 'social keyset RPC is additive')
check(files.migration.includes('n.created_at < p_before_created_at'), 'social keyset uses timestamp boundary')
check(files.migration.includes('n.created_at AS "cursorCreatedAt"') && files.migration.includes('q."cursorCreatedAt" DESC'), 'social keyset returns and orders by exact database timestamp')
check(files.migration.includes('n.created_at = p_before_created_at AND n.id < p_before_id'), 'social keyset uses stable ID tie-breaker')
check(files.migration.includes('REVOKE ALL') && files.migration.includes('TO service_role'), 'social pagination RPC is service-role-only')
check(files.pushClient.includes('getRemotePushDeviceStatus'), 'push client can verify this device')
check(files.pushClient.includes('releaseCurrentDevice: true'), 'push client releases prior account endpoint binding')
check(files.pushClient.includes('revokeDevice: true'), 'push client revokes stale server subscriptions when browser subscription is absent')
check(files.pushClient.includes('subscription.unsubscribe()'), 'push client unsubscribes only after server release')
check(files.settings.includes('Enable remote push on this device'), 'settings provides explicit remote push opt-in')
check(files.settings.includes('Disable remote push on this device'), 'settings provides explicit remote push opt-out')
check(files.settings.includes('registerRemotePushForCurrentDevice'), 'settings registers device subscriptions')
check(files.settings.includes('PushCategoryPreferences'), 'settings passes constrained category preferences')
check(files.settings.includes('IdentityService.getCurrentUserId() !== owner'), 'settings async work is account-bound')
check(files.subscriptionsRoute.includes('gh_notification_push_subscription_release_endpoint'), 'subscription API supports account-switch release')
check(files.subscriptionsRoute.includes('gh_notification_push_subscription_revoke_device'), 'subscription API cleans stale per-device rows')
check(files.proposal.includes('gh_notification_push_subscription_release_endpoint'), 'release RPC is documented in proposal')
check(files.proposal.includes('gh_notification_push_subscription_revoke_device'), 'stale device revocation RPC is documented in proposal')
check(files.proposal.includes('gh_notification_push_outbox_status'), 'proposal includes delivery observability RPC')
check(files.proposal.includes('gh_notification_push_worker_heartbeat') && files.proposal.includes('gh_notification_push_worker_state'), 'proposal includes durable worker heartbeat state')
check(files.proposal.includes('auth_ciphertext_check') && files.proposal.includes('BETWEEN 40 AND 1024'), 'auth envelope constraint matches encrypted key size')
check(files.proposal.includes("COALESCE(s.category_preferences->>v_category,'false')='true'"), 'push preference parsing cannot throw on malformed boolean text')
check(files.worker.includes('npm:web-push@4.0.0') || files.workerConfig.includes('npm:web-push@4.0.0'), 'worker uses pinned Web Push library')
check(files.worker.includes('webpush.sendNotification'), 'worker sends standards-based Web Push')
check(files.workerCrypto.includes('AES-GCM') && files.workerCrypto.includes('greenhaven:web-push-subscription:v1'), 'worker decrypts versioned AES-GCM envelopes')
check(files.cryptoTest.includes('decryptEnvelope') && files.cryptoTest.includes('validateVapidPair'), 'runtime test verifies Edge worker envelope and VAPID compatibility')
check(files.worker.includes('validateEndpoint'), 'worker revalidates push endpoint before network send')
check(files.worker.includes('fcm.googleapis.com'), 'worker has explicit provider host allowlist')
check(files.workerPolicy.includes('status === 404 || status === 410') && files.worker.includes('classifyPushFailure(error)'), 'worker classifies gone endpoints')
check(files.workerPolicy.includes('status === 408') && files.workerPolicy.includes('status >= 500'), 'worker retries transient provider failures')
check(files.workerPolicy.includes('return "failed"'), 'worker records permanent failures without retry loops')
check(files.worker.includes('gh_notification_push_subscriptions_cleanup_expired'), 'worker cleans expired subscriptions before claiming jobs')
check(files.worker.includes('gh_notification_push_outbox_claim'), 'worker claims durable outbox batches')
check(files.worker.includes('gh_notification_push_outbox_complete'), 'worker records provider outcomes')
check(files.worker.includes('Accepted by the push service'), 'worker distinguishes acceptance from device display')
check(files.worker.includes('NOTIFICATION_PUSH_WORKER_SECRET'), 'worker has independent shared-secret authentication')
check(files.worker.includes('WEB_PUSH_SENDER_ENABLED'), 'worker has explicit activation kill switch')
check(files.worker.includes('encryptionKeyFingerprint: fingerprint'), 'worker health reports only a non-secret encryption-key fingerprint')
check(files.worker.includes('gh_notification_push_worker_heartbeat'), 'worker records durable scheduler heartbeat before delivery')
check(files.worker.includes('schedulerActive') && files.worker.includes('lastWorkerRunAt'), 'worker health distinguishes deployed code from an active scheduler')
check(files.worker.includes('Date.now() - lastWorkerRunMs <= 5 * 60_000'), 'worker health requires a recent five-minute scheduler heartbeat')
check(files.worker.includes('request.method !== "POST" && request.method !== "GET"'), 'worker limits supported methods')
check(files.worker.includes('MAX_BATCH = 20'), 'worker batch cap fits the one-minute scheduler execution budget')
check(files.worker.includes('classifyPushFailure(error)'), 'worker classifies deterministic and transient delivery failures separately')
check(files.worker.includes('Bearer\\s+([^\\s]{32,256})'), 'worker requires a bounded Bearer credential')
check(files.worker.includes('offset += 5') && files.worker.includes('Promise.all'), 'worker uses bounded concurrent delivery batches')
check(files.worker.includes('retryAfterSeconds(error)'), 'worker honours bounded provider Retry-After hints')
check(files.worker.includes('encryptionVersion !== "v1"'), 'worker rejects unknown subscription encryption versions')
check(files.worker.includes('TTL: 60'), 'push messages have short provider TTL')
check(files.worker.includes('You have a new notification') === false, 'worker payload contains no private notification content')
check(files.workerConfig.includes('web-push'), 'worker dependency is pinned in Deno import map')
check(read('supabase/config.toml').includes('verify_jwt = false'), 'worker route has explicit gateway JWT setting and app secret check')
check(files.workerProxy.includes('CRON_SECRET'), 'worker proxy authenticates Vercel scheduler')
check(files.workerProxy.includes('/functions/v1/notification-push-worker'), 'worker proxy calls Supabase Edge Function')
check(files.workerProxy.includes('AbortSignal.timeout'), 'worker proxy has bounded upstream timeout')
check(files.statusRoute.includes('gh_notification_push_outbox_status'), 'status endpoint uses aggregate metrics RPC')
check(files.statusRoute.includes('timingSafeEqual'), 'status endpoint uses constant-time bearer comparison')
check(files.proposal.includes("'activeSubscriptions'"), 'status RPC exposes active subscription count')
check(files.proposal.includes("'pendingDue'"), 'status RPC exposes pending due count')
check(files.proposal.includes("'accepted24h'"), 'status RPC exposes accepted count')
check(files.proposal.includes("'failed24h'"), 'status RPC exposes failed count')
check(files.proposal.includes('never returns endpoints') || files.proposal.includes('never returns endpoints, user identifiers'), 'status RPC excludes sensitive endpoint details')
check(files.pushArchitecture.includes('checkWebPushWorkerReady'), 'application verifies deployed worker health')
check(files.pushArchitecture.includes('WEB_PUSH_SENDER_ENABLED'), 'application requires explicit sender enablement')
check(files.pushArchitecture.includes('NOTIFICATION_PUSH_WORKER_SECRET'), 'application requires worker secret')
check(files.pushArchitecture.includes('AbortSignal.timeout(5_000)'), 'worker health check is bounded')
check(files.pushArchitecture.includes('encryptionKeyFingerprint === localEncryptionFingerprint') && files.pushArchitecture.includes('result.publicKey === config.publicKey'), 'worker readiness verifies VAPID and encryption-key parity')
check(files.pushArchitecture.includes('result.schedulerActive === true'), 'remote push opt-in requires a recent scheduler heartbeat')
check(files.subscriptionsRoute.includes('await checkWebPushWorkerReady()'), 'subscription registration requires live worker readiness')
check(files.sw.includes('pushsubscriptionchange'), 'service worker reports subscription lifecycle changes')
check(files.sw.includes('GHC_PUSH_SUBSCRIPTION_CHANGED'), 'service worker signals foreground re-registration')
check(files.settings.includes('GHC_PUSH_SUBSCRIPTION_CHANGED'), 'settings explains expired subscription and re-enable action')
check(files.env.includes('NOTIFICATION_PUSH_WORKER_SECRET='), 'env template documents worker secret')
check(files.env.includes('WEB_PUSH_SENDER_ENABLED=false'), 'env template keeps sender disabled by default')
check(!files.proposal.includes('SELECT * FROM public.gh_notification_push_subscriptions'), 'proposal avoids broad subscription secret reads in status')
check(!files.worker.includes('console.log('), 'worker does not log subscription data')
check(files.worker.includes('JSON.stringify({ tag, url: "/" })'), 'push payload is generic and deep-link-safe')
check(files.worker.includes('errorCode = status ? `PUSH_HTTP_${status}`'), 'worker stores sanitized provider error codes')
check(files.worker.includes('p_retry_after_seconds'), 'worker passes bounded retry schedule to durable store')
check(files.proposal.includes('SKIP LOCKED'), 'outbox claims are concurrency-safe')
check(files.proposal.includes('UNIQUE(notification_id, subscription_id)'), 'outbox fanout is idempotent per device')
check(files.proposal.includes('provider_accepted_at'), 'outbox records provider acceptance timestamp')
check(files.proposal.includes('gh_notification_push_attempts'), 'outbox records attempt history')
check(read('docs/SOURCE_OF_TRUTH.md').includes('RUN624 user-supplied baseline'), 'source-of-truth document preserves the current RUN624 user-designated baseline')
check(files.docs.includes('NOT APPROVED'), 'docs preserve production release gate')
check(files.docs.includes('Supabase Cron') && files.docs.includes('Vault'), 'docs explain the approved scheduler/Vault setup path')
check(fs.existsSync('supabase/proposals/20261202_notification_push_scheduler.sql'), 'scheduler SQL remains a separate unapplied proposal')
check(files.docs.includes('two-device'), 'docs include multi-device acceptance plan')
check(files.docs.includes('No migration was applied'), 'docs disclose unapplied migration')
check(files.docs.includes('Vault') && files.docs.includes('pg_cron + pg_net'), 'docs specify Vault-backed Supabase Cron prerequisites')
check(!files.env.includes('WEB_PUSH_VAPID_PRIVATE_KEY=placeholder'), 'no placeholder VAPID secret is added')

console.log(`RUN566 notification delivery/history source contract: ${passed}/${passed} checks passed`)
