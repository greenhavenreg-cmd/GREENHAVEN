#!/usr/bin/env node
/** RUN545: messaging inbox, Community/Group separation, thread history and privacy contracts. */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const screen = read('components/ghc/message-screen.tsx')
const items = read('components/ghc/message-components.tsx')
const classification = read('lib/messaging/conversation-classification.ts')
const inboxApi = read('app/api/messaging/conversations/route.ts')
const store = read('lib/server/messaging/message-store.ts')
const sync = read('lib/messaging/server-messaging-sync.ts')
const packageJson = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const worklog = read('docs/UPGRADE-WORKLOG-0.338.198.md')
const checks = [
  ['Community Chat classification requires an explicit Community marker', /row\.kind === "community" \|\| row\.isCommunity === true \|\| Boolean\(String\(row\.communityId/.test(classification)],
  ['ordinary private groups are classified independently from Communities', /export function isGroupMessagingConversation/.test(classification) && /row\.kind === "group" \|\| conversation\.conversationType === "group"/.test(classification)],
  ['generic group names cannot promote a conversation into Community Chat', !/groupName/.test(classification)],
  ['Messages screen uses the shared canonical Community classifier', /isCommunityMessagingConversation/.test(screen)],
  ['opening a conversation never silently enrolls a user in Community Chat', !/apiEnsureConversationMember/.test(screen) && !/ensure-member/.test(screen)],
  ['legacy implicit Chat enrollment route is removed', !existsSync('app/api/messaging/conversations/[conversationId]/ensure-member/route.ts')],
  ['explicit Community Chat join remains available in its dedicated route', /gh_community_chat_join/.test(read('app/api/communities/[id]/chat/route.ts'))],
  ['conversation rows distinguish Community and private Group labels', /isCommunity \? `Community ·/.test(items) && /`Group · \$\{displayName\}`/.test(items)],
  ['private group threads suppress direct-only call actions and profile navigation', /const canDirectCall = !isCommunity && !isGroup/.test(screen) && /isGroup=\{isGroup\}/.test(screen) && /onCall && !isCommunity && !isGroup/.test(items) && /onVideo && !isCommunity && !isGroup/.test(items)],
  ['private group inbox filter is available and keyboard reachable', /id: "groups", label: "Groups"/.test(screen) && /"all", "dms", "groups"/.test(screen)],
  ['Direct Messages filter excludes private groups and Community Chat', /filter === "dms"[\s\S]*?c\.conversationType !== "group"/.test(screen)],
  ['Groups filter excludes Community Chat and includes private groups', /filter === "groups"[\s\S]*?c\.conversationType === "group"/.test(screen)],
  ['group empty state provides a real create-group action', /No group conversations yet/.test(screen) && /setGroupCreateOpen\(true\)/.test(screen)],
  ['search with zero results is not misreported as an empty inbox', /No conversations found/.test(screen) && /Clear search/.test(screen)],
  ['inbox search input is bounded to 120 characters', /setQuery\(value\.slice\(0, 120\)\)/.test(screen)],
  ['draft storage is namespaced by canonical account and conversation', /ghc\.message-draft\.v2\.\$\{encodeURIComponent\(accountId\)\}/.test(screen)],
  ['composer draft state is bounded to the server 8000-character limit', /value\.slice\(0, 8000\)/.test(screen) && /maxLength=\{8000\}/.test(items)],
  ['thread history can request older pages using a timestamp and message ID cursor', /before: oldest\.createdAt, beforeId: oldest\.id/.test(screen) && /beforeId/.test(sync)],
  ['older pages are deduplicated by durable message ID', /const byId = new Map<string, Message>\(current\.map\(\(message\): \[string, Message\] => \[message\.id, message\]\)\)/.test(screen)],
  ['older history is merged in chronological order', /\[\.\.\.byId\.values\(\)\]\.sort\(\(a, b\) => a\.createdAt - b\.createdAt\)/.test(screen)],
  ['older-page fetches are aborted when the selected conversation changes', /olderRequestRef\.current\?\.abort\(\)/.test(screen) && /signal: controller\.signal/.test(screen) && /controller\.signal\.aborted/.test(screen)],
  ['history pagination preserves the reader scroll position', /previous\.top \+ \(scroller\.scrollHeight - previous\.height\)/.test(screen)],
  ['history loading distinguishes loaded-window expansion from server pagination', /Show earlier loaded messages/.test(screen) && /Load earlier messages/.test(screen)],
  ['message search clears stale results before the next query resolves', /setServerSearchResults\(null\); setServerSearchTotal\(0\)/.test(screen)],
  ['message search cancels stale requests', /controller\.abort\(\)/.test(screen)],
  ['group candidate filtering uses constant-time blocked-user membership', /const blocked = new Set\(\(ghc\.blockedUsers \|\| \[\]\)\.map\(String\)\)/.test(screen) && /blocked\.has\(id\)/.test(screen)],
  ['conversation inbox reads use a durable fail-closed rate limit', /conversation-list:\$\{auth\.userId\}/.test(inboxApi) && /onUnavailable: "deny"/.test(inboxApi)],
  ['conversation inbox responses are private and vary by authentication', /Cache-Control": "no-store, private", Vary: "Cookie, Authorization"/.test(inboxApi)],
  ['independent inbox membership, preference and unread reads run concurrently', /Promise\.all\(\[[\s\S]*?memberRows[\s\S]*?allMemberRows[\s\S]*?unreadResult/.test(store)],
  ['message history remains membership-checked before data is returned', /if \(!\(await isMember\(cid, uid\)\)\)/.test(store)],
  ['message API reads retain authenticated fail-closed rate limiting', /msg-read:\$\{auth\.userId\}/.test(read('app/api/messaging/conversations/[conversationId]/messages/route.ts')) && /onUnavailable: "deny"/.test(read('app/api/messaging/conversations/[conversationId]/messages/route.ts'))],
  ['ChatHeader icon actions use the shared 44px hit-area expansion', (items.match(/gh-hit-44 inline-flex h-9 w-9/g) || []).length >= 1 && (items.match(/gh-hit-44 flex h-9 w-9/g) || []).length >= 5],
  ['Messages page title retains the shared typography token', /gh-type-title text-\[15px\]/.test(screen)],
  ['audit worklog covers eight messaging areas', ['Inbox and discovery','Conversation identity and lifecycle','Thread history and rendering','Composer and delivery','Presence and read state','Media and attachments','Search and conversation controls','Private groups, Community Chat and governance'].every((heading) => worklog.includes(`### ` + (['Inbox and discovery','Conversation identity and lifecycle','Thread history and rendering','Composer and delivery','Presence and read state','Media and attachments','Search and conversation controls','Private groups, Community Chat and governance'].indexOf(heading)+1) + `. ` + heading))],
  ['each messaging area has ten explicit audit criteria', ['Inbox and discovery','Conversation identity and lifecycle','Thread history and rendering','Composer and delivery','Presence and read state','Media and attachments','Search and conversation controls','Private groups, Community Chat and governance'].every((heading) => { const start = worklog.indexOf(`### ` + (['Inbox and discovery','Conversation identity and lifecycle','Thread history and rendering','Composer and delivery','Presence and read state','Media and attachments','Search and conversation controls','Private groups, Community Chat and governance'].indexOf(heading)+1) + `. ` + heading); const end = worklog.indexOf('\n### ', start + 5); const section = worklog.slice(start, end < 0 ? undefined : end); return (section.match(/^\d+\. /gm) || []).length === 10; })],
  ['RUN545 focused contract is registered in static and prebuild pipelines', packageJson.scripts['verify:static'].includes('check-run545-messaging-production.mjs') && packageJson.scripts['prebuild:checks'].includes('check-run545-messaging-production.mjs')],
  ['release package, lockfile and root package metadata are synchronized', typeof packageJson.version === 'string' && packageJson.version.length > 0 && lock.version === packageJson.version && lock.packages[''].version === packageJson.version],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN545 Messaging production contracts: ${checks.length}/${checks.length} passed`)
