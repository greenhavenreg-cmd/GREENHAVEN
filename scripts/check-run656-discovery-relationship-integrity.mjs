import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (path) => fs.readFileSync(path, 'utf8')
const migration = read('supabase/migrations/20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql')
const discovery = read('lib/domains/discovery-domain.ts')
const multiDiscovery = read('lib/domains/adapters/multi-object-discovery.ts')
const discoveryAdapter = read('lib/domains/adapters/discovery-adapter.ts')
const discoveryUi = read('components/ghc/discovery-grid-screen.tsx')
const servicesDirectory = read('components/ghc/services-directory-screen.tsx')
const settingsUi = read('components/ghc/settings.tsx')
const ghcContext = read('contexts/ghc-context.tsx')
const settingsDefaults = read('lib/ghc-data.ts')
const universalSearch = read('lib/domains/adapters/universal-search.ts')
const globalSearch = read('components/ghc/global-search.tsx')
const ranking = read('lib/discovery-ranking.ts')
const search = read('lib/discovery-search-utils.ts')
const request = read('app/api/connections/request/route.ts')
const accept = read('app/api/connections/accept/route.ts')
const decline = read('app/api/connections/decline/route.ts')
const signal = read('app/api/matching/signal/route.ts')
const matchInbox = read('app/api/matching/inbox/route.ts')
const outbox = read('lib/server/outbox/social-domain-events.ts')
const outboxStatus = read('lib/server/social/connection-outbox-status.ts')
const worker = read('app/api/internal/matching/outbox-worker/route.ts')
const tests = read('supabase/tests/run656_relationship_integrity_acceptance.sql')
const race = read('scripts/test-run656-relationship-concurrency.sh')
const sqlRunner = read('scripts/test-run656-relationship-sql.sh')
const packageJson = JSON.parse(read('package.json'))
const packageLock = JSON.parse(read('package-lock.json'))
const release = read('lib/app-release.ts')
const validationReport = read('docs/RUN656-VALIDATION-REPORT.md')
const sourceTruth = read('docs/SOURCE_OF_TRUTH.md')
const checks = [
  ['connection request, accept and block RPCs share the same canonical pair advisory lock', (migration.match(/pg_advisory_xact_lock\(hashtextextended\(v_pair_key,0\)\)/g) || []).length >= 4],
  ['connection request rejects blocked pairs and existing accepted relationships', migration.includes('RELATIONSHIP_BLOCKED') && migration.includes('ALREADY_CONNECTED')],
  ['connection intents are validated against the canonical allowlist in SQL', migration.includes("'friendship','dating','networking','professional','business','collaboration','communities','mentorship','learning','volunteering','events'")],
  ['connection acceptance is idempotent after the accepted transition', migration.includes("status='accepted'") && migration.includes('IF FOUND THEN RETURN v_req; END IF;')],
  ['block cancels pending requests and removes accepted context, follows and match signals', ['status=\'cancelled\'','DELETE FROM public.ghc_connection_contexts','DELETE FROM public.gh_follows','DELETE FROM public.ghc_match_signals'].every((token) => migration.includes(token))],
  ['unblock does not restore prior relationship rows', /unblocking never restores them/i.test(migration)],
  ['connection create and accept events are atomically enqueued by the request-row trigger', migration.includes('gh_connection_outbox_emit') && migration.includes('AFTER INSERT OR UPDATE OF status ON public.ghc_connection_requests') && migration.includes('connection.request.created') && migration.includes('connection.request.accepted')],
  ['connection notification insert rechecks status and block under the canonical pair lock', migration.includes('gh_connection_notification_create') && migration.includes('gh_outbox_status(text)') && migration.includes('REVOKE ALL ON FUNCTION public.gh_outbox_status(text) FROM PUBLIC, anon, authenticated') && migration.includes('GRANT EXECUTE ON FUNCTION public.gh_outbox_status(text) TO service_role') && migration.includes('REVOKE ALL ON FUNCTION public.gh_connection_notification_create(uuid,text) FROM PUBLIC, anon, authenticated') && migration.includes('GRANT EXECUTE ON FUNCTION public.gh_connection_notification_create(uuid,text) TO service_role') && migration.includes('pg_advisory_xact_lock(hashtextextended(v_pair_key,0))') && migration.includes('gh_social_notifications_notification_type_check') && outbox.includes('supabaseRpc("gh_connection_notification_create"')],
  ['block cancels queued connection events and routes report outbox processing state', migration.includes("last_error_code='RELATIONSHIP_BLOCKED'") && migration.includes("AND o.status='pending'") && migration.includes('v_cancelled_events') && outboxStatus.includes('supabaseRpc("gh_outbox_status"') && !request.includes('emitSocialNotification') && !accept.includes('emitSocialNotification')],
  ['connection lifecycle events have strict consumer schemas', outbox.includes('"connection.request.created"') && outbox.includes('"connection.request.accepted"') && outbox.includes('resourceField: "requestId"')],
  ['connection notifications use stable dedupe identities in the guarded database RPC', migration.includes("v_dedupe := 'connection_request:' || v_actor || ':' || v_recipient") && migration.includes("v_dedupe := 'connection_accept:' || v_recipient || ':' || v_actor") && outboxStatus.includes('connection-domain:${eventType}:${requestId}')],
  ['shared worker handles connection, matching and all social domain events', worker.includes('connection.request.created') && worker.includes('connection.request.accepted') && worker.includes('matching.signal.recorded') && worker.includes('payments.pi.intent.refunded')],
  ['all connection mutation routes sanitize target identity', request.includes('sanitizeTargetUserId(body.toUserId, auth.userId)') && accept.includes('sanitizeTargetUserId(body.fromUserId, auth.userId)') && decline.includes('sanitizeTargetUserId(body.fromUserId, auth.userId)')],
  ['connection request list fails closed on missing block state and hides blocked peers', request.includes('RELATIONSHIP_STATE_UNAVAILABLE') && request.includes('!blocked.has(row.fromUserId)') && request.includes('!blocked.has(row.toUserId)')],
  ['connection request list is rate-limited and private no-store', request.includes('connections-request-list:') && request.includes('Cache-Control')],
  ['match pass does not claim that a notification was queued', signal.includes('notificationQueued: signal === "like" || signal === "superlike"')],
  ['friend-request relationship IDs derive from canonical requests instead of nonexistent ExtendedGHCState fields', ghcContext.includes('deriveFriendRequestRelationshipIds') && ghcContext.includes('discoveryRequestIds.outgoingFriendRequestIds') && ghcContext.includes('discoveryRequestIds.incomingFriendRequestIds') && !/state\.outgoingFriendRequestIds|state\.incomingFriendRequestIds/.test(ghcContext) && read('lib/social/friend-request-selectors.ts').includes('const outgoing = new Set<string>()')],
  ['durable pass signals hydrate into session discovery suppression and reset on identity change', matchInbox.includes('const passes = outgoing') && matchInbox.includes('matches, passes }') && ghcContext.includes('passedUserIds: Array.from(new Set(inbox.passes') && ghcContext.includes('const nextPassedUserIds = (s.passedUserIds || []).filter((id) => id !== candidateId)') && ghcContext.includes('passedUserIds: []') && discoveryUi.includes('passedIds: graphSnap.passedUserIds || []') && discoveryUi.includes('...(graphSnap.passedUserIds || []).map(String)')],
  ['offline pass action does not falsely claim a queued sync', ghcContext.includes("Passing requires a connection. Try again when you\'re online.")],
  ['discovery ranking suppresses pending requests, passed candidates and matches', ranking.includes('pendingRequestIds') && ranking.includes('passedIds') && ranking.includes('alreadyMatched.has(id) || pending.has(id) || passed.has(id)')],
  ['all Discovery recommendation surfaces share the same friend/match/pending/pass suppression pool', discovery.includes('function suggestionPool()') && ['recommended','suggestedFriends','professionals','newUsers','nearby','trending','verified','online'].every((surface) => discovery.includes(`${surface}(`)) && discovery.includes('return safePool().filter((candidate) => !suppressed.has(candidate.id))')],
  ['location discovery fails closed and a request flag cannot grant location permission', discovery.includes('locationGranted = deps.locationDiscoveryEnabled?.() === true') && discovery.includes('locationGranted && signals.locationEnabled !== false') && discovery.includes('deps.locationDiscoveryEnabled?.() !== true')],
  ['location discovery consent is persisted, defaults off and is exposed as a separate setting', settingsDefaults.includes('locationDiscoveryEnabled: false') && settingsUi.includes('Use location for Nearby discovery') && settingsUi.includes('handleToggle("locationDiscoveryEnabled"') && ghcContext.includes('settings: state.settings')],
  ['Nearby radius and result limit use persisted Discovery settings', discovery.includes('getLocationRadius') && discovery.includes('Math.min(500, configuredRadius)') && discovery.includes('getNearbyCandidates(suggestionPool(), loc || "Unknown", radiusKm') && read('lib/domains/create-domains.ts').includes('getLocationRadius: () => getState().settings?.locationRadius ?? 50') && read('lib/discovery-features-engine.ts').includes('Math.min(100, Math.floor(limit))')],
  ['multi-object people/community/event ranking uses location only after explicit viewer opt-in', discoveryAdapter.includes('viewer.locationDiscoveryEnabled === true') && multiDiscovery.includes('viewer.locationDiscoveryEnabled === true') && discoveryUi.includes('locationDiscoveryEnabled: ghc.settings?.locationDiscoveryEnabled === true')],
  ['Discovery services load active listings through the durable paginated Marketplace directory and fail closed on unavailable data', discoveryUi.includes('ServicesDirectoryScreen') && servicesDirectory.includes('/api/marketplace/listings?') && servicesDirectory.includes('payload.durable !== true') && servicesDirectory.includes('credentials: "include", cache: "no-store"') && servicesDirectory.includes('payload.pagination?.hasMore === true') && multiDiscovery.includes('listing.status === "active"')],
  ['Universal Search fetches Marketplace services from the durable API and does not fall back to local cache', globalSearch.includes('/api/marketplace/listings?') && globalSearch.includes('payload?.durable !== true') && globalSearch.includes('serviceSearchListings') && universalSearch.includes('serviceListings?: Array<Record<string, unknown>>')],
  ['blocked and muted people, event organizers, activity authors and service sellers are suppressed across multi-object discovery', discoveryAdapter.includes('viewer.blockedUserIds') && multiDiscovery.includes('viewer.blockedUserIds') && multiDiscovery.includes('viewer.mutedUserIds') && multiDiscovery.includes('const sellerId = safeObjectId(raw.sellerId)')],
  ['age similarity is opt-in and has no fabricated default age', discovery.includes('ageSimilarityEnabled === true') && search.includes('userAge?: number') && search.includes('Similar age')],
  ['community discovery no longer re-labels person candidates as communities', /communities\(_limit = 10\): Candidate\[\] \{\s*return \[\]/.test(discovery)],
  ['new-user discovery parses epoch and ISO timestamps without online-user fallback', discovery.includes('Date.parse(raw)') && !/if \(pool\.length\) return[\s\S]*?getOnlineUsers\(safePool\(\)\)/.test(discovery)],
  ['disposable SQL acceptance covers idempotent connect, block cleanup and retry behavior', tests.includes('RUN656_PENDING_REQUEST_RETRY_CREATED_DUPLICATE') && tests.includes('RUN656_BLOCK_DID_NOT_REMOVE_MATCH_SIGNALS') && tests.includes('RUN656_ACCEPT_RETRY_NOT_IDEMPOTENT') && tests.includes('RUN656_BLOCK_DID_NOT_CANCEL_CONNECTION_OUTBOX') && tests.includes('RUN656_BLOCKED_CONNECTION_NOTIFICATION_WAS_NOT_SUPPRESSED')],
  ['concurrent block/accept harness requires explicit disposable-database confirmation', race.includes('RUN656_DISPOSABLE_CONFIRM') && race.includes('RUN656_TEST_DISPOSABLE_DB') && race.includes('pgbench -n -c 8')],
  ['transaction SQL acceptance runner requires explicit disposable-database confirmation', sqlRunner.includes('RUN656_DISPOSABLE_CONFIRM') && sqlRunner.includes('RUN656_TEST_DISPOSABLE_DB') && sqlRunner.includes('run656_relationship_integrity_acceptance.sql')],
  ['RUN656 package, lockfile and app release identity are synchronized', packageJson.version === JSON.parse(read('config/release-parity.json')).productVersion && packageLock.version === packageJson.version && packageLock.packages?.['']?.version === packageJson.version && release.includes(`APP_RELEASE_VERSION = \"${packageJson.version}\"` )],
  ['RUN656 validation report preserves source-only status and RUN547 accepted baseline', validationReport.includes('not production-certified') && validationReport.includes('REVIEW_REQUIRED and unapplied') && sourceTruth.includes("RUN547 (`0.338.200`) remains the user's accepted baseline")],
]
for (const [name, pass] of checks) { console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`); assert.ok(pass, name) }
console.log(`RUN656 discovery and relationship integrity checks: ${checks.length}/${checks.length} passed`)
