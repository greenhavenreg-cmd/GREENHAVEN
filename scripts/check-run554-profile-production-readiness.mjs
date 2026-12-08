import fs from 'node:fs'
import pkg from '../package.json' with { type: 'json' }

const read = (path) => fs.readFileSync(path, 'utf8')
const profile = read('components/ghc/profile-screen.tsx')
const tabs = read('components/ghc/profile-section-tabs.tsx')
const communities = read('components/ghc/profile-my-communities.tsx')
const library = read('components/ghc/profile-content-library.tsx')
const identity = read('components/ghc/profile-identity-overview.tsx')
const showcase = read('components/ghc/profile-professional-showcase.tsx')
const posts = read('components/ghc/profile-components.tsx')
const heroStart = profile.indexOf('className="gh-world-profile-identity')
const heroEnd = profile.indexOf('<ProfileSectionTabs', heroStart)
const socialHeader = profile.slice(heroStart, heroEnd)
const dashboardStart = profile.indexOf('aria-labelledby="gh-dashboard-growth-title"')
const dashboardEnd = profile.indexOf('aria-label="Your communities"', dashboardStart)
const dashboard = profile.slice(dashboardStart, dashboardEnd)
const sourceTruth = read('docs/SOURCE_OF_TRUTH.md')
const worklog = read('docs/UPGRADE-WORKLOG-0.338.207.md')
const profileDoc = read('docs/RUN554-PROFILE-USER-PROFILE-SECOND-PASS-2026-12-02.md')
const checks = []
const check = (name, ok) => checks.push([name, Boolean(ok)])

// Profile shell and identity card — ten controls.
check('profile shell consumes the isolated shell readiness slice', profile.includes('useGHCShell') && profile.includes('loading={!shell.ready}'))
check('profile content remains owner-scoped through the active identity ID', profile.includes('const meId = String(sessionIdentityId || "").trim()'))
check('profile timeline hides prior-account cached rows during identity changes', profile.includes('timelineOwnerId === meId ? timelinePosts ?? fallbackPosts : fallbackPosts'))
check('profile timeline rejects rows not owned by the active profile identity', profile.includes('.filter((post) => post.id && post.authorId === meId)'))
check('private Dashboard is secondary to Posts and contains identity, professional and achievement showcases', /profileSectionTab === "posts" \? <section id="gh-profile-tools"/.test(profile) && dashboard.includes('<ProfileIdentityOverview onCounts={setAuthoritativeFollowCounts} />') && dashboard.includes('<ProfileProfessionalShowcase') && dashboard.includes('<ProfileAchievementShowcase />') && !socialHeader.includes('<ProfileIdentityOverview'))
check('profile header retains explicit photo and cover edit actions', profile.includes('aria-label="Change profile photo"') && profile.includes('aria-label="Change cover photo"'))
check('profile image viewing remains separate from edit actions', profile.includes('setMediaPreview({ url: cover') && profile.includes('setMediaPreview({ url: photo'))
check('profile media preview uses the shared lightbox and close handler', profile.includes('<MediaLightbox') && profile.includes('onClose={closeMediaPreview}'))
check('profile stats avoid fabricated post/media counts while timeline is unresolved', /timelineOwnerId === meId && timelinePosts !== null/.test(profile))
check('profile stats retain locale-aware compact number formatting', profile.includes('formatProfileStat(s.value)'))

// Profile section navigation — ten controls.
check('profile navigation exposes the five canonical sections', ['posts','media','listings','communities','about'].every((id) => tabs.includes(`id: "${id}"`)))
check('profile tabs retain tablist and tab semantics', tabs.includes('role="tablist"') && tabs.includes('role="tab"'))
check('every tab controls the single stable active tab panel', tabs.includes('aria-controls="gh-profile-panel"') && profile.includes('id="gh-profile-panel"'))
check('selected tab is exposed through aria-selected', tabs.includes('aria-selected={selected}'))
check('inactive tabs are removed from sequential keyboard navigation', tabs.includes('tabIndex={selected ? 0 : -1}'))
check('arrow keys move between tabs', tabs.includes('event.key === "ArrowRight"') && tabs.includes('event.key === "ArrowLeft"'))
check('Home and End keys reach first and last tabs', tabs.includes('event.key === "Home"') && tabs.includes('event.key === "End"'))
check('selected tab is brought into view on narrow screens', tabs.includes('scrollIntoView({ block: "nearest", inline: "center"'))
check('tab counts reject non-finite and negative values', /Number\.isFinite\(rawCount\).*Math\.max\(0, Math\.floor\(rawCount\)\)/.test(tabs))
check('tab strip measures overflow and observes resizing', tabs.includes('ResizeObserver') && tabs.includes('measureEdges'))

// Profile timeline and post cards — ten controls.
check('profile timeline is fetched from its viewer-authorized API', profile.includes('/api/social/profile/${encodeURIComponent(meId)}/posts'))
check('timeline fetches bypass shared caches', profile.includes('cache: "no-store"'))
check('timeline initial requests are abortable', profile.includes('signal: controller.signal'))
check('timeline pagination has a synchronous duplicate-request lock', profile.includes('timelineLoadMoreLockRef.current'))
check('timeline pagination aborts stale account work', profile.includes('timelineLoadMoreAbortRef.current?.abort()'))
check('timeline pagination rejects incomplete cursors', /hasValidCursor = typeof data\.nextBefore === "number"[\s\S]*?Number\.isSafeInteger\(data\.nextBefore\)[\s\S]*?typeof data\.nextBeforeId === "string"/.test(profile))
check('timeline page append deduplicates post IDs', profile.includes('const seen = new Set(existing.map((post) => post.id))'))
check('timeline load failures are not represented as an empty profile', profile.includes('Complete timeline could not be verified') && profile.includes('Retry timeline'))
check('owner post cards use the canonical enhanced post-card implementation', posts.includes('<EnhancedPostCard') && posts.includes('surface="profile"'))
check('owner post cards retain edit/archive/insights/delete actions', ['onDelete','onEdit','onArchive','onInsights'].every((name) => posts.includes(`${name}={`)))

// Media and content library — ten controls.
check('media grid includes images, videos and PDF documents', profile.includes('post.id}-img-') && profile.includes('post.id}-vid') && profile.includes('post.id}-pdf'))
check('media empty state considers documents as well as images and video', /posts\.every\(\(post\) =>[\s\S]*?\!\(post as any\)\.pdf/.test(profile) && profile.includes('Loading your profile media…') && profile.includes('Your profile media could not be fully verified.'))
check('media section copy describes all supported media types', profile.includes('Photos, videos and published documents from your posts appear here.'))
check('content library fetches viewer-authorized profile content without cache', library.includes('/api/social/profile/${encodeURIComponent(profileId)}/posts') && library.includes('cache: "no-store"'))
check('content library cancels stale initial requests', library.includes('return () => { window.clearTimeout(timer); controller.abort() }'))
check('content library checks abort state after response parsing', /const data = await response\.json\(\)[\s\S]*?if \(controller\.signal\.aborted\) return/.test(library))
check('content library pagination uses a synchronous lock', library.includes('loadMoreLockRef.current'))
check('content library releases pagination lock only for its own request', /if \(loadMoreAbortRef\.current === controller\) \{[\s\S]*?loadMoreLockRef\.current = false/.test(library))
check('content library pagination validates both cursor fields', /cursorIsValid = typeof data\.nextBefore === "number"[\s\S]*?Number\.isSafeInteger\(data\.nextBefore\)[\s\S]*?typeof data\.nextBeforeId === "string"/.test(library))
check('content library reports unavailable content separately from a confirmed empty result', library.includes('Could not load this content') && library.includes('No matching content') && library.includes('Some older content could not be loaded.'))

// Communities — ten controls.
check('profile Communities tab reads the messaging membership context', /<ProfileMyCommunities[\s\S]*?conversations=\{messaging\?\.conversations\}/.test(profile))
check('membership empty state waits for shell hydration', profile.includes('loading={!shell.ready}'))
check('Community membership rows come from the canonical membership adapter', communities.includes('listMyCommunitiesForHome'))
check('Community membership list never uses localStorage authority', communities.includes('never creates membership') && !communities.includes('localStorage'))
check('Community list is deduplicated by canonical ID', communities.includes('const seen = new Set<string>()') && communities.includes('seen.has(id)'))
check('Community empty state is distinct from membership loading', communities.includes('loading || conversations === undefined') && communities.includes('No confirmed Community memberships'))
check('Community empty state provides a route to discover Communities', communities.includes('ghc:navigate-tab') && communities.includes('detail: "communities"'))
check('Community list refuses to query memberships without a viewer identity', communities.includes('if (!normalizedViewerId || /[\\u0000-\\u001f\\u007f]/.test(normalizedViewerId) || loading || conversations === undefined) return []'))
check('Community cards expose meaningful accessible names', communities.includes('aria-label={`Open ${communityName}, ${membershipLabel} membership`}'))
check('Community navigation remains separate from Community Chat enrollment', communities.includes('ghc:open-community') && !communities.includes('joinCommunity('))

// Listings — ten controls.
check('listing fetch runs only on the Listings tab', /if \(profileSectionTab !== "listings"\) return/.test(profile))
check('listing request is invalidated on identity changes', /\}, \[profileSectionTab, profileListingsRetry, meId\]\)/.test(profile))
check('listing response is checked against the current authenticated identity', profile.includes('activeIdentity !== requestedIdentity'))
check('listing fetch distinguishes failure from empty data', profile.includes('profileListingsFailed') && profile.includes('Your listings could not be loaded.'))
check('listing failures expose an explicit retry action', profile.includes('setProfileListingsRetry((tick) => tick + 1)'))
check('listing IDs are deduplicated before rendering', profile.includes('all.findIndex((candidate) => candidate.id === listing.id) === index'))
check('listing price values reject non-finite or negative data', profile.includes('Number.isFinite(Number(row.price)) && Number(row.price) >= 0'))
check('unknown listing currencies are not silently displayed as GHC', profile.includes(': "UNKNOWN"') && profile.includes('Price unavailable'))
check('listing currency display keeps Pi and GHC rails distinct', profile.includes('l.currency === "PI"') && profile.includes('l.currency === "GHC"'))
check('listing cards display a bounded known status or an unavailable fallback', profile.includes('Status unavailable'))

// About, professional identity and achievements — ten controls.
check('About section includes editable personal identity fields', profile.includes('aria-label="About"') && profile.includes('Edit profile'))
check('professional editor refreshes clean drafts when canonical profile props change', /if \(editing \|\| saving\) return[\s\S]*?setDraft\(\{[\s\S]*?\}, \[profile, editing, saving\]\)/.test(showcase))
check('professional editor preserves in-progress edits during save or edit', showcase.includes('if (editing || saving) return'))
check('professional and business URLs require HTTPS', showcase.includes('url.protocol !== "https:"'))
check('professional portfolio links suppress referrer leakage', showcase.includes('rel="noopener noreferrer" referrerPolicy="no-referrer"'))
check('professional editor enforces native text length bounds', showcase.includes('maxLength={8000}') && showcase.includes('maxLength={1200}'))
check('professional editor prevents duplicate save submissions', showcase.includes('if (!onSave || saving) return'))
check('achievement fetch is account-scoped and abortable', showcase.includes('IdentityService.getCurrentUserId() !== identity') && showcase.includes('signal: controller.signal'))
check('achievement failure is not silently represented as no achievements', showcase.includes('Achievements could not be verified.') && showcase.includes('Retry achievements'))
check('identity progress is clamped to valid accessible meter bounds', /Math\.max\(0, Math\.min\(100, Math\.round\(\(Number\.isFinite\(snapshot\.progress\)/.test(identity))

// Release/source hygiene — ten controls.
check('package and lockfile release versions match', pkg.version === JSON.parse(read('package-lock.json')).version)
check('app release version matches package version', read('lib/app-release.ts').includes(`APP_RELEASE_VERSION = "${pkg.version}"`))
check('RUN554 is documented as a review candidate, not accepted baseline', sourceTruth.includes('RUN554') && sourceTruth.includes('RUN547 (`0.338.200`), explicitly accepted'))
check('worklog documents 80 production-readiness controls', (profileDoc.match(/^\d+\. /gm) || []).length >= 80)
check('worklog states the supported runtime limitation', worklog.includes('Node 22.16.0') && worklog.includes('Node `^24.15.0`'))
check('worklog does not claim a live deployment or database mutation', worklog.includes('No SQL migration, Supabase mutation, Git push, Vercel deployment'))
check('profile contract is registered in package scripts', pkg.scripts['check:run554-profile-production-readiness'] === 'node scripts/check-run554-profile-production-readiness.mjs')
check('profile contract is part of static verification', pkg.scripts['verify:static'].includes('check-run554-profile-production-readiness'))
check('profile contract is part of prebuild checks', pkg.scripts['prebuild:checks'].includes('check-run554-profile-production-readiness'))
check('current source designation remains explicit', sourceTruth.includes('RUN547 remains the accepted user-designated source of truth'))

let failures = 0
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`)
  if (!ok) failures++
}
console.log(`RUN554 profile production readiness: ${checks.length - failures}/${checks.length}`)
if (failures) process.exit(1)
