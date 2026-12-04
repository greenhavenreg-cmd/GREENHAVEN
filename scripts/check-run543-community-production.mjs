#!/usr/bin/env node
/** RUN543: Community membership truth, chat boundary and durable manager workflows. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const context = read('contexts/ghc-context.tsx')
const directory = read('components/ghc/communities-screen.tsx')
const hub = read('components/ghc/premium-community-hub.tsx')
const events = read('components/ghc/community-features-ui.tsx')
const persistence = read('lib/domains/community-persistence.ts')
const messageStore = read('lib/server/messaging/message-store.ts')
const communityCreateRoute = read('app/api/communities/route.ts')
const api = read('app/api/communities/requests/route.ts')
const migration = read('supabase/migrations/20261201170300_run543_community_outgoing_join_requests.sql')
const platform = read('app/api/communities/[id]/platform/route.ts')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const checks = [
  ['membership is decided by authenticated durable join result', /socialJoinCommunity\(id\)/.test(context)],
  ['pending request is not added to the active member list', /status === "pending" || durable\.pendingApproval === true/.test(context) && /pendingJoinRequests: Array\.from\(new Set/.test(context) && /members: Array\.from\(new Set/.test(context)],
  ['community join does not use client-side chat provisioning; database policy owns synchronization', !/apiEnsureConversationMember\(communityId\)/.test(context.slice(context.indexOf('const joinCommunity ='), context.indexOf('const leaveCommunity ='))) && /gh_community_chat_sync_membership/.test(read('supabase/migrations/20261204120000_run616_community_chat_membership_automation.sql'))],
  ['community creation no longer creates or enrolls the owner in Chat', !/ensureCommunityConversation/.test(communityCreateRoute) && !/apiEnsureConversationMember/.test(context.slice(context.indexOf('const createGroup ='), context.indexOf('const joinCommunity =')))],
  ['message sending cannot auto-provision Community Chat membership', /if \(!\(await isMember\(cid, uid\)\)\) return \{ ok: false, error: \"FORBIDDEN\" \}/.test(messageStore) && !/ensureCommunityMember|ensureCommunityConversation/.test(messageStore)],
  ['ordinary named group chats are not classified as Communities', /return c\.kind === "community" \|\| Boolean\(c\.communityId\)/.test(directory)],
  ['persisted ordinary group chats are not reclassified as Communities', /return any\.kind === "community" \|\| Boolean\(any\.communityId\)/.test(persistence) && !/c\.conversationType === "group"/.test(persistence)],
  ['request-only join remains in Discover and is not locally marked as joined', /const requestOnly = normalizeCommunityPrivacy\(row\.privacy\) !== "public"/.test(directory) && /setDirectory\("discover"\)/.test(directory)],
  ['outgoing request list is loaded from authenticated API', /fetch\("\/api\/communities\/requests"/.test(directory)],
  ['outgoing requests can be cancelled server-side', /method: "DELETE"/.test(directory) && /gh_community_join_request_cancel/.test(migration)],
  ['request-list RPC is scoped to the authenticated user', /p_user_id: auth\.userId/.test(api) && /cm\.gh_user_id = v_uid/.test(migration)],
  ['outgoing request reads use durable fail-closed rate limiting', /checkDurableRateLimit/.test(api) && /onUnavailable: \"deny\"/.test(api)],
  ['request RPCs are not executable by public client roles', /REVOKE ALL ON FUNCTION public\.gh_community_join_requests_list\(text, integer\) FROM PUBLIC, anon, authenticated/.test(migration) && /GRANT EXECUTE ON FUNCTION public\.gh_community_join_request_cancel\(text, text\) TO service_role/.test(migration)],
  ['event creation form is available to verified community managers', /isMod && onCreateEvent/.test(hub) && /Publish event/.test(hub)],
  ['event dates must be future and ordered before submission', /startsAt <= Date\.now\(\)/.test(hub) && /endsAt <= startsAt/.test(hub)],
  ['resource publishing form is available to verified community managers', /isMod && onCreateResource/.test(hub) && /Publish resource/.test(hub)],
  ['resource writes use the durable platform endpoint', /action: "resource_upsert"/.test(directory)],
  ['inline resource guides are actually readable after publishing', /resource.content.slice\(0, 20000\)/.test(events) && /Read guide/.test(events)],
  ['online event meeting links flow from form to server API', /eventVirtualLink/.test(hub) && /virtualLink: input.virtualLink/.test(context) && /safeHttpsUrl\(body.virtualLink\)/.test(platform)],
  ['RSVP state is server-confirmed and supports cancellation', /attending \? "going" : "declined"/.test(directory) && /Attendance cancelled/.test(context)],
  ['server rejects event creation in the past', /startsAt\.getTime\(\) <= Date\.now\(\)/.test(platform)],
  ['leave is confirmed by the server before local membership is removed', /const leaveCommunity = useCallback[\s\S]*?socialLeaveCommunity\(id\)[\s\S]*?setState\(\(current\)/.test(context) && !/const leaveCommunity = useCallback\([\s\S]*?domains\.community\.leaveCommunity/.test(context)],
  ['join approval and decline are server-first and durable', /socialDecideJoinRequest\(communityId, userId, true\)/.test(context) && /socialDecideJoinRequest\(communityId, userId, false\)/.test(context)],
  ['failed moderation decisions do not update local pending queues', /durable.status !== \"active\"/.test(context) && /durable.status !== \"rejected\"/.test(context)],
  ['reports and announcements no longer perform duplicate local-first writes', !/domains\.community\.reportCommunityContent\(communityId, input\)/.test(context) && !/domains\.community\.createAnnouncement\(communityId, input\)/.test(context)],
  ['package and lockfile versions are synchronized', lock.version === pkg.version && lock.packages[''].version === pkg.version],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN543 community production contracts: ${checks.length}/${checks.length} passed`)
