#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const read = (path) => readFileSync(join(root, path), 'utf8')
const app = read('components/ghc/app.tsx')
const profile = read('components/ghc/profile-screen.tsx')
const tabs = read('components/ghc/profile-section-tabs.tsx')
const preview = read('components/ghc/profile-preview-page.tsx')
const privacy = read('app/api/social/profile/[userId]/route.ts')
const profilePosts = read('app/api/social/profile/[userId]/posts/route.ts')
const profileVisibility = read('lib/server/social/profile-visibility.ts')
const followRoute = read('app/api/social/follows/route.ts')
const socialContext = read('contexts/ghc-context.tsx')
const release = read('lib/app-release.ts')
const pkg = JSON.parse(read('package.json'))
const checks = [
  ['release metadata matches the current package version', release.includes(`APP_RELEASE_VERSION = "${pkg.version}"`)],
  ['peer profiles retain privacy-projected professional identity', /professional\s*,/.test(app) && /business\s*,/.test(app) && /profileMode: row\.profileMode/.test(app)],
  ['public profile hydration retains portfolio skills and mode', /skills: Array\.isArray\(row\.skills\)/.test(app) && /professional,/.test(app) && /business,/.test(app)],
  ['server-filtered discovery profiles survive transient detail outages', /setPeerProfile\(local \|\| null\)/.test(app) && /socialGetProfile\(userId\)/.test(app) && /if \(local && !local\.isSample && !explicitDenial\)/.test(app)],
  ['stale profile responses are fenced and explicit privacy/auth denials fail closed', /publicProfileRequestRef/.test(app) && /requestId !== publicProfileRequestRef\.current/.test(app) && /PROFILE_PRIVATE/.test(app) && /PROFILE_UNAVAILABLE/.test(app) && /setPeerProfile\(null\)/.test(app)],
  ['peer profile loads recent posts with authenticated viewer credentials', preview.includes('/api/social/profile/') && preview.includes('/posts?limit=3') && preview.includes('credentials: "include"')],
  ['profile timeline enforces profile-level privacy before the content RPC', /getServerProfile\(profileId\)/.test(profilePosts) && /canViewProfileByVisibility\(auth\.userId, profileId, visibility\)/.test(profilePosts) && /PROFILE_PRIVATE/.test(profilePosts)],
  ['matches-only profiles require reciprocal durable like signals', profileVisibility.includes('ghc_match_signals') && profileVisibility.includes('outgoing.data.length > 0') && profileVisibility.includes('incoming.data.length > 0')],
  ['both profile identity and timeline use the shared visibility resolver', /canViewProfileByVisibility/.test(privacy) && /canViewProfileByVisibility/.test(profilePosts)],
  ['direct-message action handles blocked or unavailable conversation creation', /if \(!conversationId\)/.test(app) && /Messaging is unavailable or restricted/.test(app)],
  ['profile likes wait for a durable match-signal response before acknowledging success', /socialMatchSignal\(targetId, "like"\)/.test(app) && /result\.durable === false/.test(app) && /const result = await onLike\(\)/.test(preview) && /setLiked\(true\)/.test(preview)],
  ['profile follow action uses the server-authoritative follow toggle', /await followUser\(peerProfile\.id\)/.test(app) && /socialFetchFollowStatus\(userId\)/.test(socialContext) && /setFollowUser\(userId, !status\.isFollowing\)/.test(socialContext)],
  ['profile detail API returns server-authorized follow and direct-message permissions', /canReceiveDirectMessage\(auth\.userId, targetUserId\)/.test(privacy) && /canMessage:/.test(privacy) && /canFollow:/.test(privacy) && /hasMutualMatch/.test(privacy)],
  ['follow endpoint enforces recipient follow privacy and reciprocal-match requirements', /FOLLOW_RESTRICTED/.test(followRoute) && /whoCanFollow/.test(followRoute) && /hasMutualMatch/.test(followRoute)],
  ['profile preview gates follow and direct-message controls using server permissions', /disabled=\{!canMessage\}/.test(preview) && /disabled=\{!canFollow \|\| followPending\}/.test(preview) && /canMessage=\{peerProfilePermissions\.canMessage\}/.test(app) && /canFollow=\{peerProfilePermissions\.canFollow\}/.test(app)],
  ['client follow action does not incorrectly apply the viewer privacy policy to the target', !/privacyCanFollow/.test(socialContext)],
  ['share action creates a profile-specific deep link', /\?profile=\$\{encodeURIComponent\(meId\)\}/.test(profile)],
  ['application resolves profile deep links through canonical profile event', /searchParams\.get\("profile"\)/.test(app) && /ghc:open-profile/.test(app)],
  ['owner About presents professional/business portfolio and achievements', /id="gh-profile-about"/.test(profile) && /<ProfileProfessionalShowcase/.test(profile) && /<ProfileAchievementShowcase/.test(profile)],
  ['social metrics do not display fabricated zeroes while authoritative counts load', /timelinePosts === null \? "—"/.test(profile) && /authoritativeFollowCounts\?\.followers \?\? "—"/.test(profile)],
  ['authoritative identity snapshot supplies follow counts', /<ProfileIdentityOverview onCounts=\{setAuthoritativeFollowCounts\}/.test(profile)],
  ['peer profile hides unknown relationship counts instead of inventing zeroes', /followersCount\?: number/.test(privacy) && /typeof candidate\.followersCount === "number"/.test(preview) && /typeof candidate\.followingCount === "number"/.test(preview)],
  ['profile tabs expose ARIA panel relationships and keyboard navigation', /aria-controls="gh-profile-panel"/.test(tabs) && /id=\{`gh-profile-tab-\$\{tab\.id\}`\}/.test(tabs) && /ArrowRight/.test(tabs) && /ArrowLeft/.test(tabs) && /role=\"tabpanel\"/.test(profile)],
  ['peer preview consumes professional showcase in read-only mode', /<ProfileProfessionalShowcase profile=\{candidate\} readOnly/.test(preview)],
  ['public profile API uses privacy projection and strips private economy', /projectPublicProfile\(full/.test(privacy) && /delete \(profile as Record<string, unknown>\)\.wallet/.test(privacy) && /delete \(profile as Record<string, unknown>\)\.membership/.test(privacy)],
]
let passed = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`)
  if (ok) passed++
}
console.log(`Priority 5 Profile transformation: ${passed}/${checks.length}`)
if (passed !== checks.length) process.exit(1)
