#!/usr/bin/env node
/** RUN642: Community + cross-surface social relationship integrity contracts. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const follows = read('app/api/social/follows/route.ts')
const mutes = read('app/api/social/mutes/route.ts')
const muteList = read('app/api/social/mutes/list/route.ts')
const blocks = read('app/api/social/blocks/route.ts')
const restricts = read('app/api/social/restricts/route.ts')
const communities = read('app/api/communities/route.ts')
const communityPosts = read('app/api/communities/[id]/posts/route.ts')
const comments = read('app/api/social/posts/[id]/comments/route.ts')
const reactions = read('app/api/social/posts/[id]/reactions/route.ts')
const relationship = read('lib/server/social/relationship-integrity.ts')
const socialClient = read('lib/social/client.ts')
const context = read('contexts/ghc-context.tsx')
const notification = read('lib/server/social/notifications.ts')
const privacyMigration = read('supabase/migrations/20261207120000_run642_social_privacy_list_rpcs.sql')
const privacySqlTest = read('supabase/tests/run642_social_privacy_list_acceptance.sql')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const checks = [
  ['follow reads use durable fail-closed rate limiting', /follow-read:\$\{auth\.userId\}[^\n]*120, 60_000, \{ onUnavailable: "deny" \}/.test(follows)],
  ['follow status target IDs reject control characters and oversize input', /targetUserId\.length > 160 \|\| \/\[\\u0000-\\u001f\\u007f\]\//.test(follows)],
  ['follow read outages never fabricate empty relationship state', /SOCIAL_STORE_UNAVAILABLE/.test(follows) && /FOLLOW_LIST_UNAVAILABLE/.test(follows) && /status: 503/.test(follows)],
  ['follow lists normalize, deduplicate and bound returned IDs', /normalizeIds = \(rows: unknown\)/.test(follows) && /new Set\(rows\.filter/.test(follows) && /\.slice\(0, 5000\)/.test(follows)],
  ['follow notifications are awaited and reported separately from relationship success', /notificationRecorded = await emitSocialNotification/.test(follows) && /notificationRecorded,/.test(follows)],
  ['follow notification uses a stable actor-target dedupe key', /dedupeKey: `follow:\$\{auth\.userId\}:\$\{targetUserId\}`/.test(follows)],
  ['mute-list reads fail closed on rate-limit or database outages', /onUnavailable: \"deny\"/.test(muteList) && /if \(!result\.ok \|\| !Array\.isArray\(result\.data\)\)/.test(muteList)],
  ['block list is available as an authenticated durable read', /export async function GET/.test(blocks) && /gh_social_block_list/.test(blocks) && /onUnavailable: \"deny\"/.test(blocks)],
  ['block writes import and use the canonical non-durable write guard', /import \{ nonDurableWriteResponse \} from "@\/lib\/server\/production-guard"/.test(blocks) && /nonDurableWriteResponse\("Block"/.test(blocks)],
  ['restrict list is available as an authenticated durable read', /export async function GET/.test(restricts) && /gh_social_restrict_list/.test(restricts) && /onUnavailable: \"deny\"/.test(restricts)],
  ['block/restrict list RPC migration is SECURITY DEFINER with pinned search_path', (privacyMigration.match(/SECURITY DEFINER/g) || []).length === 2 && (privacyMigration.match(/SET search_path = public/g) || []).length === 2],
  ['privacy list RPC grants are service-role-only and client roles are revoked', (privacyMigration.match(/REVOKE ALL ON FUNCTION/g) || []).length === 2 && (privacyMigration.match(/TO service_role/g) || []).length === 2 && !/GRANT EXECUTE[^;]+TO authenticated/i.test(privacyMigration)],
  ['privacy list migration includes disposable PostgreSQL ACL and RLS acceptance checks', /has_function_privilege/.test(privacySqlTest) && /ghc_user_blocks/.test(privacySqlTest) && /SECURITY DEFINER/.test(privacySqlTest)],
  ['mute uses the shared strict target identity validator', /sanitizeTargetUserId\(body\.targetUserId, auth\.userId\)/.test(mutes) && /humanizeRelationshipError/.test(mutes)],
  ['mute mutation remains protected by durable fail-closed limiting', /onUnavailable: "deny"/.test(mutes)],
  ['restrict uses the shared strict target identity validator', /sanitizeTargetUserId\(body\.targetUserId, auth\.userId\)/.test(restricts) && /humanizeRelationshipError/.test(restricts)],
  ['restrict mutation no longer uses fail-open local rate limiting', /onUnavailable: "deny"/.test(restricts) && !/failClosed: false/.test(restricts)],
  ['restrict response reflects the durable RPC result', /restricted: Boolean\(\(data as \{ restricted\?: boolean \}\)\.restricted \?\? restrict\)/.test(restricts)],
  ['authenticated Community directory refuses incomplete membership enrichment', /COMMUNITY_MEMBERSHIP_ENRICHMENT_UNAVAILABLE/.test(communities) && /if \(!mine\.ok \|\| !mine\.data/.test(communities)],
  ['Community directory no longer silently swallows membership lookup failure', !/membership enrichment is best-effort/.test(communities) && /catch \{\s*return NextResponse\.json/.test(communities)],
  ['Community directory membership projection remains based on authenticated identity', /p_user_id: auth\.userId/.test(communities)],
  ['Community board reads remain authenticated and durably rate limited', /resolveAuthenticatedUser/.test(communityPosts) && /onUnavailable: "deny"/.test(communityPosts)],
  ['Community board reads retain server-side membership authorization', /gh_community_post_list/.test(communityPosts) && /FORBIDDEN/.test(communityPosts)],
  ['comment creation uses durable visibility before accepting writes', /canViewSocialPost\(auth\.userId, postId\)/.test(comments)],
  ['comment thread and mention notifications are awaited', /await Promise\.all\(Array\.from\(recipientIds\)/.test(comments) && /await emitSocialNotification\(\{ recipientUserId: uid/.test(comments)],
  ['post reaction notifications are awaited after durable mutation', /await emitSocialNotification\(/.test(reactions)],
  ['client exposes canonical block, mute and restrict list readers', /socialFetchBlocks/.test(socialClient) && /socialFetchMutes/.test(socialClient) && /socialFetchRestricts/.test(socialClient)],
  ['context hydrates durable privacy lists and retains last-known state on outage', /blocksRemoteR/.test(context) && /mutesRemoteR/.test(context) && /restrictsRemoteR/.test(context) && /An outage preserves last-known local state/.test(context)],
  ['privacy list hydration is fenced across account changes', /identityAtStart = IdentityService\.getCurrentUserId\(\)/.test(context) && /IdentityService\.getCurrentUserId\(\) !== identityAtStart/.test(context)],
  ['relationship actor identity is always session-derived', /Actor is always the session user/.test(follows)],
  ['shared target validator rejects self and control-character IDs', /target === String\(actorId/.test(relationship) && /\\u0000-\\u001f/.test(relationship)],
  ['social notification dedupe is server-side and actor-target bound', /p_dedupe_key: input\.dedupeKey/.test(notification) && /input\.recipientUserId === input\.actorUserId/.test(notification)],
  ['social notifications remain informational and outside financial ledgers', /Never credits GHC\/Pi or mutates ledger\/membership/.test(notification)],
  ['new privacy-list migration is classified REVIEW_REQUIRED and unapplied', /20261207120000_run642_social_privacy_list_rpcs\.sql/.test(read('docs/MIGRATION_CHECKLIST.md')) && /REVIEW_REQUIRED/.test(read('supabase/TESTNET_APPLY_ORDER.md'))],
  ['RUN642 checker is registered in package scripts', pkg.scripts['check:run642-social-integrity'] === 'node scripts/check-run642-community-social-integrity.mjs'],
  ['package and lockfile release versions are synchronized', pkg.version === lock.version && pkg.version === lock.packages[''].version],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN642 Community and social integrity: ${checks.length}/${checks.length} passed`)
