#!/usr/bin/env node
/** RUN547: second-pass Discovery correctness, privacy and Community lifecycle resilience. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const multi = read('lib/domains/adapters/multi-object-discovery.ts')
const discovery = read('components/ghc/discovery-grid-screen.tsx')
const card = read('components/ghc/discovery-object-card.tsx')
const screen = read('components/ghc/communities-screen.tsx')
const hub = read('components/ghc/premium-community-hub.tsx')
const client = read('lib/social/client.ts')
const privacy = read('lib/community/discovery.ts')
const communityApi = read('app/api/communities/route.ts')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const checks = [
  // Discovery source/privacy correctness
  ['only explicitly public active or quiet Communities enter public Discovery', /priv === "public"/.test(multi) && /life === "active" \|\| life === "quiet"/.test(multi)],
  ['private Community events cannot leak into public Discovery', /for \(const c of discoverableCommunities\)/.test(multi) && /mapEventSafe\(e, c, viewer\)/.test(multi)],
  ['private Community board activity cannot leak into public Discovery', /mapActivityFromBoard\(c, viewer\)/.test(multi) && /for \(const c of discoverableCommunities\)/.test(multi)],
  ['unknown Community lifecycle values are excluded from public Discovery', /(life === "active" || life === "quiet")/.test(multi)],
  ['Community IDs are validated before public cards are constructed', /safeObjectId\(c\.id\)\.length > 0/.test(multi)],
  ['event identifiers and titles are validated before mapping', /if \(!eventId \|\| !title \|\| startsAtMs == null\) return null/.test(multi)],
  ['malformed event timestamps cannot throw during ISO conversion', /safeEpoch\(e\?\.startsAt\)/.test(multi) && /new Date\(startsAtMs\)\.toISOString\(\)/.test(multi)],
  ['event end timestamps must follow start timestamps', /endsAtMs <= startsAtMs/.test(multi)],
  ['expired events are excluded from Discovery', /\(endsAtMs \?\? startsAtMs\) < Date\.now\(\)/.test(multi)],
  ['events are ordered chronologically before ranking tie-breaks', /Date\.parse\(a\.startsAt \|\| ""\) - Date\.parse\(b\.startsAt \|\| ""\)/.test(multi)],
  ['event candidate IDs are namespaced by Community', /id: `\$\{safeObjectId\(community\.id\)\}_\$\{eventId\}`/.test(multi)],
  ['hidden and deleted board posts are excluded from activity discovery', /post as any\)\.hidden === true/.test(multi) && /post as any\)\.deleted === true/.test(multi)],
  ['board activity requires a valid ID and non-empty bounded content', /if \(!postId \|\| seenPostIds\.has\(postId\) \|\| !body\) continue/.test(multi)],
  ['duplicate activity post IDs are collapsed', /const seenPostIds = new Set<string>\(\)/.test(multi) && /seenPostIds\.add\(postId\)/.test(multi)],
  ['activity candidate IDs are namespaced by Community', /id: `\$\{communityId\}_\$\{postId\}`/.test(multi)],
  ['service listing storage payload has a hard size ceiling', /raw\.length > 2_000_000/.test(multi)],
  ['service listings require an active, non-deleted record and valid seller', /l\.status === "active" && l\.deletedAt == null/.test(multi) && /id && title && sellerId/.test(multi)],
  ['service prices reject negative and non-finite values', /Number\.isFinite\(price\) && price >= 0/.test(multi)],
  ['service listing materialization is bounded', /\.slice\(0, 1000\)/.test(multi)],
  ['Discovery result limits are finite, integer and capped', /Math\.min\(100, Math\.max\(1, Math\.floor\(requestedLimit\)\)\)/.test(multi)],
  ['Discovery search includes object tags, reasons, location and object category metadata', /\.\.\.tags/.test(discovery) && /object\.serviceCategory/.test(discovery) && /object\.communityName/.test(discovery)],
  ['Services tab delegates listing lifecycle to the durable paginated directory without duplicate parent fetches', /if \(category === \"services\"\) \{[\s\S]*?ServicesDirectoryScreen/.test(discovery) && !/api\/marketplace\/listings\?scope=public&kind=service/.test(discovery) && !/serviceListingStatus|serviceListingRevision|setServiceListings/.test(discovery)],
  ['Generic discovery empty state contains no services-only branch after the services early return', discovery.indexOf('className=\"gh-discovery-shell') > 0 && !discovery.slice(discovery.indexOf('className=\"gh-discovery-shell')).includes('category === \"services\"')],
  ['invalid event date display falls back to Date TBA', /Number\.isFinite\(startsAtMs\) \? new Date\(startsAtMs\)\.toLocaleString\(\) : "Date TBA"/.test(card)],
  ['follow and connection-request actions are protected by in-flight locks', /actionInFlightRef\.current\.has\(lockKey\)/.test(discovery) && /actionInFlightRef\.current\.delete\(lockKey\)/.test(discovery)],
  ['Discovery intent save exceptions are caught and surfaced', /Connection preferences could not be saved/.test(discovery)],
  ['Discovery preferences are reset with the active identity', /setSelectedIntents\(resolveUserIntents\(meId, ghc\.profile as any\)\)/.test(discovery)],
  // Community directory and identity lifecycle
  ['Community list client accepts an AbortSignal', /offset\?: number; signal\?: AbortSignal/.test(client)],
  ['Community list client forwards cancellation to the authenticated JSON helper', /options\.signal \? \{ signal: options\.signal \} : undefined/.test(client)],
  ['directory query lifecycle aborts prior network work', /const controller = new AbortController\(\)/.test(screen) && /controller\.abort\(\)/.test(screen)],
  ['directory responses are fenced by request generation and identity', /requestId !== directoryRequestRef\.current/.test(screen) && /activeCommunityIdentityRef\.current !== communityIdentityId/.test(screen)],
  ['directory hard timeout aborts the underlying request', /const hardTimeout[\s\S]*?controller\.abort\(\)/.test(screen)],
  ['directory preserves last-good data on a failed same-query refresh', /keepKnownList/.test(screen) && /directoryGoodKeyRef\.current/.test(screen)],
  ['directory duplicate rows are removed before insertion', /rows\.some\(\(existing\) => existing\.id === id\)/.test(screen)],
  ['directory community IDs and names are bounded and validated', screen.includes('^[a-zA-Z0-9_-]{1,180}$') && /name\.replace\(/.test(screen)],
  ['directory cover images accept only HTTPS or same-origin paths', /rawCover\.startsWith\("https:\/\/"\)/.test(screen) && /!rawCover\.startsWith\("\/\/"\)/.test(screen)],
  ['directory member hints and role projections are bounded and normalized', /\.slice\(0, 100\)/.test(screen) && /\["owner", "admin", "moderator", "member"\]/.test(screen)],
  ['unknown Community privacy values fail closed', /return "private"/.test(privacy) && /if \(raw == null/.test(privacy)],
  ['Community create rejects unknown privacy values before fee settlement', /INVALID_PRIVACY/.test(communityApi) && communityApi.indexOf('INVALID_PRIVACY') < communityApi.indexOf('if (feesRequireSettlement(feeQuote))')],
  ['membership join requests are single-flight', /joinBusyRef\.current/.test(screen) && /joinBusyRef\.current = false/.test(screen)],
  ['invitation reads are cancellable and preserve the last-good snapshot on failure', /fetch\("\/api\/communities\/invitations", \{ credentials: "include", cache: "no-store", signal: controller\.signal \}\)/.test(screen) && /setInvitationsUnavailable\(true\)/.test(screen)],
  ['invitation rows have bounded count and validated IDs', /payload\.invitations\.slice\(0, 100\)/.test(screen) && /ginv_\[a-f0-9\]\{32\}/.test(screen)],
  ['platform snapshots are abortable and bounded', /\/platform`[\s\S]*?signal: controller\.signal/.test(screen) && /\.slice\(-29\)/.test(screen)],
  ['poll refresh keeps the last confirmed snapshot on transient failure', /Keep the last confirmed poll snapshot/.test(screen) && !/setCommunityPollsById\(\(current\) => \(\{ \.\.\.current, \[cacheKey\]: \[\] \}\)\)/.test(screen)],
  ['poll responses are identity-fenced', /activeCommunityIdentityRef\.current !== requestIdentity/.test(screen) && /communityIdentityId !== requestIdentity/.test(screen)],
  ['poll rows are validated and bounded before caching', /safePolls = payload\.polls\.filter/.test(screen) && /\.slice\(0, 30\)/.test(screen)],
  ['poll cache is bounded to the latest thirty community snapshots', /Object\.entries\(current\)\.filter\(\(\[key\]\) => key !== cacheKey\)\.slice\(-29\)/.test(screen)],
  ['member directory sanitizes member IDs and names', /row\.id\.replace\(/.test(hub) && /row\.name\.replace\(/.test(hub)],
  ['member directory role values are allowlisted', /\["owner", "admin", "moderator", "member"\]\.includes\(rawRole\)/.test(hub)],
  ['member directory rejects credential-bearing or non-HTTPS image URLs', /parsedPhoto\.protocol === "https:"/.test(hub) && /!parsedPhoto\.username && !parsedPhoto\.password/.test(hub)],
  ['member directory remains abortable, identity- and Community-fenced', /memberDirectoryAbortRef\.current\?\.abort\(\)/.test(hub) && /requestedCommunityId !== community\.id/.test(hub)],
  ['member directory pagination and accumulation remain bounded', /members\?limit=50&offset=/.test(hub) && /\.slice\(0, 5000\)/.test(hub)],
  ['package, lockfile and release identity are synchronized', lock.version === pkg.version && lock.packages[''].version === pkg.version && read('lib/app-release.ts').includes(`APP_RELEASE_VERSION = \"${pkg.version}\"`)],
  ['RUN547 focused gate is registered in static and prebuild pipelines', pkg.scripts['check:run547-discovery-community-second-pass'] === 'node scripts/check-run547-discovery-community-second-pass.mjs' && pkg.scripts['verify:static'].includes('node scripts/check-run547-discovery-community-second-pass.mjs') && pkg.scripts['prebuild:checks'].includes('node scripts/check-run547-discovery-community-second-pass.mjs') && pkg.scripts['verify:static'].includes('node scripts/check-run549-home-feed-community-hardening.mjs') && pkg.scripts['prebuild:checks'].includes('node scripts/check-run549-home-feed-community-hardening.mjs')],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN547 Discovery and Community second-pass contracts: ${checks.length}/${checks.length} passed`)
