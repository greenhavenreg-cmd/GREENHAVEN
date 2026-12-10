#!/usr/bin/env node
/** RUN544: second-pass Community reliability, authorization and rendering contracts. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const directoryApi = read('app/api/communities/route.ts')
const postsApi = read('app/api/communities/[id]/posts/route.ts')
const chatApi = read('app/api/communities/[id]/chat/route.ts')
const platformApi = read('app/api/communities/[id]/platform/route.ts')
const membersApi = read('app/api/communities/[id]/members/route.ts')
const hub = read('components/ghc/premium-community-hub.tsx')
const screen = read('components/ghc/communities-screen.tsx')
const migration = read('supabase/migrations/20261201170300_run543_community_outgoing_join_requests.sql')
const pollMigration = read('supabase/migrations/20261201170400_run544_durable_community_polls.sql')
const pollApi = read('app/api/communities/[id]/polls/route.ts')
const features = read('components/ghc/community-features-ui.tsx')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const checks = [
  ['authenticated community directory reads have a durable fail-closed budget', /community-directory-list:\$\{auth\.userId\}/.test(directoryApi) && /onUnavailable: "deny"/.test(directoryApi)],
  ['community directory responses are private and vary by authentication', /Cache-Control": "no-store, private", Vary: "Cookie, Authorization"/.test(directoryApi)],
  ['community post reads have a durable fail-closed budget', /community-posts:\$\{auth\.userId\}/.test(postsApi) && /onUnavailable: "deny"/.test(postsApi)],
  ['community chat-state reads have a durable fail-closed budget', /community-chat-state:\$\{auth\.userId\}/.test(chatApi) && /onUnavailable: "deny"/.test(chatApi)],
  ['community platform reads have a durable fail-closed budget', /community-platform:\$\{auth\.userId\}/.test(platformApi) && /onUnavailable: "deny"/.test(platformApi)],
  ['member directory pagination rejects malformed values', /INVALID_PAGINATION/.test(membersApi) && membersApi.includes('limitRaw') && /rawOffset > 5000/.test(membersApi)],
  ['member directory page size is bounded to 100', /rawLimit > 100/.test(membersApi)],
  ['member-management affordances use server-verified role, not cached role', /verifiedCommunityRole === "owner" \|\| verifiedCommunityRole === "admin"/.test(hub) && !/\(community\.role === "owner" \|\| community\.role === "admin"\)/.test(hub)],
  ['role labels, governance model, admin stats and owner leave visibility use verified role', hub.includes('role: verifiedCommunityRole || "guest"') && hub.includes('(community as any).stats && (verifiedCommunityRole === "owner" || verifiedCommunityRole === "admin")') && hub.includes('community.isJoined && verifiedCommunityRole !== "owner"')],
  ['role checks are aborted when the community or identity changes', /roles`, \{ credentials: "include", cache: "no-store", signal: controller\.signal \}\)/.test(hub) && /controller\.abort\(\)/.test(hub)],
  ['governance reads use authenticated credentials and cancellation', /moderation-log\?communityId=.*credentials: "include", signal: controller\.signal/.test(hub) && /reports\?communityId=.*credentials: "include", signal: controller\.signal/.test(hub)],
  ['board post merge skips malformed ids and caps rendered rows', /if \(id\) byId\.set\(id, post\)/.test(hub) && /\.slice\(0, 100\)/.test(hub)],
  ['announcement sorting is memoized without dropping older announcements', /const sortedAnnouncements = useMemo\([\s\S]*?\[announcements\]/.test(hub) && !hub.slice(hub.indexOf('const sortedAnnouncements'), hub.indexOf('const pinnedAnnouncements')).includes('.slice(0, 50)')],
  ['empty My Communities state offers discover and create paths', /No communities joined yet/.test(screen) && /Discover communities/.test(screen) && /Create one/.test(screen)],
  ['outgoing request inbox distinguishes unavailable state from empty state', /outgoingRequestsUnavailable/.test(screen) && /outgoingRequestsLoading/.test(screen)],
  ['outgoing requests are cancellable with server-confirmed success', /method: "DELETE"/.test(screen) && /payload\?\.durable !== true/.test(screen)],
  ['pending join requests remain distinct from active membership', /requestOnly/.test(screen) && /setDirectory\("discover"\)/.test(screen)],
  ['event creation rejects past starts at the server boundary', /startsAt\.getTime\(\) <= Date\.now\(\)/.test(platformApi)],
  ['resource URLs reject unsafe schemes and protocol-relative paths', /url\.protocol !== "https:"/.test(platformApi) && /text\.startsWith\("\/\/"\)/.test(platformApi)],
  ['Community Chat access follows durable membership and policy state', /effectiveCanChat = !!community\.isJoined && !!canChat && !!chatState\?\.enabled && !!chatState\?\.chatMember/.test(hub) && /gh_community_chat_sync_membership/.test(read('supabase/migrations/20261204120000_run616_community_chat_membership_automation.sql'))],
  ['outgoing request RPCs remain service-role only', /REVOKE ALL ON FUNCTION public\.gh_community_join_requests_list\(text, integer\) FROM PUBLIC, anon, authenticated/.test(migration) && /GRANT EXECUTE ON FUNCTION public\.gh_community_join_request_cancel\(text, text\) TO service_role/.test(migration)],
  ['community polls have a dedicated authenticated API', /export async function GET/.test(pollApi) && /export async function POST/.test(pollApi)],
  ['poll creation is rate-limited and bounded', /failClosed: true/.test(pollApi) && /readBoundedJson\(request, 12 \* 1024\)/.test(pollApi)],
  ['poll create validates two to eight distinct non-empty choices', /rawOptions.length < 2/.test(pollApi) && /rawOptions.length > 8/.test(pollApi) && /uniqueTexts.size !== options.length/.test(pollApi)],
  ['polls close within a bounded thirty-day window', /30 \* 24 \* 60 \* 60 \* 1000/.test(pollApi)],
  ['poll questions and options reject control characters and polls close no sooner than one hour', /\\u0000-\\u001f/.test(pollApi) && /60 \* 60 \* 1000/.test(pollApi) && /interval '1 hour'/.test(pollMigration)],
  ['poll creation is a single atomic community RPC', /gh_community_poll_create/.test(pollApi) && /INSERT INTO public\.gh_posts/.test(pollMigration) && /INSERT INTO public\.gh_polls/.test(pollMigration)],
  ['poll list is scoped to active members and non-deleted communities', /gh_community_poll_list/.test(pollApi) && /v_status <> 'active'/.test(pollMigration) && /JOIN public\.gh_communities community ON community\.id = post\.community_id AND community\.deleted_at IS NULL/.test(pollMigration)],
  ['poll vote validates membership, open status and option ownership', /gh_community_poll_vote/.test(pollApi) && /POLL_CLOSED/.test(pollMigration) && /INVALID_OPTION/.test(pollMigration)],
  ['poll votes are unique per user and poll', /PRIMARY KEY \(poll_id, user_id\)/.test(read('supabase/migrations/20261022010036_gh_social_core.sql')) && /ON CONFLICT \(poll_id, user_id\) DO NOTHING/.test(pollMigration) && /FOR SHARE/.test(pollMigration)],
  ['poll RPCs are service-role only', /REVOKE ALL ON FUNCTION public\.gh_community_poll_create/.test(pollMigration) && /GRANT EXECUTE ON FUNCTION public\.gh_community_poll_vote/.test(pollMigration)],
  ['community hub loads durable polls and wires create and vote actions', /fetch\(`\/api\/communities\/\$\{encodeURIComponent\(communityId\)\}\/polls`/.test(screen) && /onCreatePoll=/.test(screen) && /onVotePoll=/.test(screen)],
  ['poll vote snapshots are scoped to the current account identity', /const requestIdentity = communityIdentityId/.test(screen) && /const cacheKey = `\$\{requestIdentity\}:\$\{communityId\}`/.test(screen) && /selectedPollCacheKey/.test(screen)],
  ['poll vote UI waits for server confirmation and reports failures', /const result = await onVote\(optionId\)/.test(features) && /Vote was not saved/.test(features)],
  ['poll card clears local vote state when account-scoped viewer state changes', /const confirmedVotedOption = Array\.isArray\(userVoted\)/.test(features) && /setLocalVotedOption\(confirmedVotedOption\)/.test(features) && /\[poll\.id, confirmedVotedOption\]/.test(features)],
  ['poll UI keeps unavailable separate from empty', /pollsUnavailable/.test(hub) && /temporarily unavailable/.test(hub) && /No polls yet/.test(hub)],
  ['package and lockfile versions are synchronized', lock.version === pkg.version && lock.packages[''].version === pkg.version],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN544 Community depth contracts: ${checks.length}/${checks.length} passed`)
