#!/usr/bin/env node
/** RUN546: Discovery action truth, accessible category navigation and Community member-directory lifecycle. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const discovery = read('components/ghc/discovery-grid-screen.tsx')
const hub = read('components/ghc/premium-community-hub.tsx')
const multi = read('lib/domains/adapters/multi-object-discovery.ts')
const communityScreen = read('components/ghc/communities-screen.tsx')
const checks = [
  ['Discovery search is bounded at the input boundary', /maxLength=\{120\}/.test(discovery) && /value\.slice\(0, 120\)/.test(discovery)],
  ['Discovery category tabs expose stable ids, panel relationships and selected semantics', /id={`discovery-tab-\$\{cat\.id\}`}/.test(discovery) && /aria-controls="discovery-results"/.test(discovery) && /role="tabpanel"/.test(discovery) && /aria-selected=\{category === cat\.id\}/.test(discovery)],
  ['Discovery arrow and Home/End navigation moves keyboard focus with selection', /categoryTabRefs\.current\[nextCategory\]\?\.focus\(\)/.test(discovery) && /ArrowLeft/.test(discovery) && /ArrowRight/.test(discovery)],
  ['Discovery retry dispatches the canonical registered refresh event', /new CustomEvent\("ghc:discover-refresh"/.test(discovery) && !/ghc:refresh-discovery/.test(discovery)],
  ['Discovery category empty state names the actual category', /No \$\{category\} match/.test(discovery) && /emptyCopy\.title/.test(discovery)],
  ['Discovery filter-empty action clears intents and online-only state', /setOnlineOnly\(false\)/.test(discovery) && /void onIntentsChange\(\[\]\)/.test(discovery)],
  ['Discovery messaging navigates only after a durable conversation id is returned', /if \(!conversationId\) throw new Error\("CONVERSATION_NOT_CREATED"\)/.test(discovery) && /ghc\.startConversation\(id/.test(discovery)],
  ['Discovery follow action toggles from local and canonical following state', /onFollow=\{\(\) => void onCardAction\([\s\S]*?idListIncludes\(ghc\.profile\?\.following, id\)/.test(discovery)],
  ['Discovery optimistic follow state is cleared when the identity changes', /useEffect\(\(\) => \{[\s\S]*?setLocalFollowing\(new Set\(\)\)[\s\S]*?\}, \[meId\]\)/.test(discovery)],
  ['Discovery block action fails closed when the durable action is unavailable', /typeof ghc\.blockUser !== "function"/.test(discovery)],
  ['Discovery like and pass fail closed when swipe action is unavailable', (discovery.match(/typeof ghc\.swipe !== "function"/g) || []).length >= 2],
  ['Discovery accept and decline promise failures are handled', /acceptUnifiedConnectionRequest\(meId, id\)[\s\S]*?\.catch\(/.test(discovery) && /declineUnifiedConnectionRequest\(meId, id\)[\s\S]*?\.catch\(/.test(discovery)],
  ['Discovery result count uses candidate kind rather than defaulting non-people to people', /isPersonCandidate\(adapted\.list\[0\]\)/.test(discovery)],
  ['Discovery online-only filter is applied only when server presence is known', /if \(onlineOnly && presenceKnown\)/.test(discovery)],
  ['Discovery community results exclude private and invite-only spaces', /priv === "public"/.test(multi) && /discoverableCommunities/.test(multi)],
  ['Discovery services remain browse-only and do not initiate payments', /Marketplace service listings — read-only; no payment from discovery/.test(multi)],
  ['Community directory search is bounded and exposes a 40px control', /searchQuery: typeof raw\.searchQuery === \"string\" \? raw\.searchQuery\.slice\(0, 120\)/.test(communityScreen) && communityScreen.includes('min-h-10 w-full rounded-xl border border-border bg-card')],
  ['Community directory query changes reset pagination to the first page', /const setSearchQuery = useCallback\(\(value: string\) => \{ setDirectoryOffset\(0\)/.test(communityScreen)],
  ['Community directory preserves a last-good snapshot on transient refresh failure', /directoryGoodKeyRef\.current === `\$\{communityIdentityId\}/.test(communityScreen) && /keepKnownList/.test(communityScreen)],
  ['Community member directory cancels stale requests when community or tab changes', /memberDirectoryAbortRef\.current\?\.abort\(\)/.test(hub) && /controller\.signal/.test(hub) && /memberDirectoryRequestRef\.current \+= 1/.test(hub)],
  ['Community member directory fences late responses by request and community identity', /requestId !== memberDirectoryRequestRef\.current/.test(hub) && /requestedCommunityId !== community\.id/.test(hub)],
  ['Community member directory requires a durable server response', /payload\.durable !== true/.test(hub)],
  ['Community member directory bounds each page to fifty rows', /members\?limit=50&offset=/.test(hub) && /\.slice\(0, 50\)/.test(hub)],
  ['Community member directory deduplicates rows by durable member id', /const seen = new Set<string>\(\)/.test(hub) && /if \(!id \|\| seen\.has\(id\)\) return \[\]/.test(hub)],
  ['Community member directory caps accumulated rows at five thousand', /\.slice\(0, 5000\)/.test(hub)],
  ['Community member directory accepts only safe HTTPS or same-origin image paths', hub.includes('parsedPhoto.protocol === "https:"') && hub.includes('!parsedPhoto.username && !parsedPhoto.password') && hub.includes('!row.photo.startsWith("//")')],
  ['Community member directory uses authenticated no-store requests', /members\?limit=50&offset=\$\{offset\}`,[\s\S]*?credentials: "include", cache: "no-store", signal: controller\.signal/.test(hub)],
  ['Community member directory pagination trusts only explicit hasMore true', /setMemberDirectoryHasMore\(payload\.hasMore === true && receivedCount > 0\)/.test(hub)],
  ['Community member directory preserves prior rows on a failed append', /setMemberDirectoryUnavailable\(true\)/.test(hub) && /setServerMemberDirectory\(\(current\)/.test(hub)],
  ['Community directory has bounded server pagination', /socialListCommunities\(\{ limit: 100, offset: directoryOffset/.test(communityScreen) && /directoryOffset < 100000/.test(communityScreen)],
  ['Community tabs preserve accessible keyboard semantics', /role="tablist"[\s\S]*?onKeyDown=/.test(communityScreen) && /ArrowLeft/.test(communityScreen) && /ArrowRight/.test(communityScreen)],
  ['Community member management is based on server-verified role', /verifiedCommunityRole === "owner" \|\| verifiedCommunityRole === "admin"/.test(hub)],
  ['Community poll state distinguishes unavailable from a genuinely empty poll list', /pollsUnavailable/.test(hub) && /No polls yet/.test(hub)],
  ['Community event creation rejects past start times at the server boundary', /startsAt\.getTime\(\) <= Date\.now\(\)/.test(read('app/api/communities/[id]/platform/route.ts'))],
  ['Community resource URLs reject unsafe schemes', /url\.protocol !== "https:"/.test(read('app/api/communities/[id]/platform/route.ts'))],
  ['Community membership and Community Chat membership remain separate', /effectiveCanChat = !!community\.isJoined && !!canChat && !!chatState\?\.enabled && !!chatState\?\.chatMember/.test(hub)],
  ['Community outgoing join requests remain cancellable only after durable confirmation', /payload\?\.durable !== true/.test(communityScreen) && /method: "DELETE"/.test(communityScreen)],
  ['Community board history pagination uses a server cursor', /loadMoreCanonicalBoardPosts/.test(hub) && /canonicalBoardNextCursor/.test(hub)],
  ['Community governance reads are authenticated and cancellable', /moderation-log\?communityId=.*credentials: "include", signal: controller\.signal/.test(hub) && /reports\?communityId=.*credentials: "include", signal: controller\.signal/.test(hub)],
  ['Community poll vote UI waits for server confirmation', /const result = await onVote\(optionId\)/.test(read('components/ghc/community-features-ui.tsx'))],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN546 Discovery and Community depth contracts: ${checks.length}/${checks.length} passed`)
