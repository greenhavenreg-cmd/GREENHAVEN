import fs from 'node:fs'
import path from 'node:path'

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8')
const feed = read('components/ghc/enhanced-feed-screen.tsx')
const card = read('components/ghc/enhanced-post-card.tsx')
const identity = read('lib/identity/identity-service.ts')
const auth = read('contexts/pi-auth-context.tsx')
const logout = read('app/api/auth/logout/route.ts')
const pkg = JSON.parse(read('package.json'))
const checks = [
  ['Home has a semantic page hierarchy header', feed.includes('<FoundationPageHeader') && feed.includes('Your world, in one place')],
  ['Feed content is centered and bounded for wide viewports', feed.includes('mx-auto w-full max-w-3xl')],
  ['Feed discovery remains derived from visible ranked content', feed.includes('const discoveryTopics = useMemo') && feed.includes('const discoveryCreators = useMemo') && feed.includes('const discoveryCommunities = useMemo')],
  ['Feed ranking and account-scoped preferences remain canonical', feed.includes('rankFeed(') && feed.includes('ghc.feed-preferences.v2:${feedPreferenceOwnerId}')],
  ['Feed card foundation remains scoped to feed surface', card.includes('data-gh-foundation={surface === "feed" ? "post-card" : undefined}')],
  ['Video media avoids eager network preloading', card.includes('<DurableVideo src={post.video} preload="none"')],
  ['Post media retains responsive image sizing', card.includes('sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 720px"')],
  ['Identity service exposes monotonic transition fencing', identity.includes('beginTransition(): number') && identity.includes('isCurrentTransition(transitionId: number)')],
  ['Stale auth responses are rejected before identity mutation', identity.includes('input.transitionId !== undefined && !this.isCurrentTransition(input.transitionId)')],
  ['Pi auth initializes a fenced identity transition', auth.includes('const identityTransitionId = IdentityService.beginTransition()')],
  ['Sign-out invalidates pending auth and clears canonical identity', auth.includes('IdentityService.clear()') && auth.includes('Invalidate any in-flight Pi/API response')],
  ['Sign-out requests durable server-session revocation and reports uncertainty', auth.includes('fetch("/api/auth/logout"') && auth.includes('credentials: "include"') && auth.includes('server session revocation could not be confirmed')],
  ['Logout endpoint revokes durable session and clears the HttpOnly cookie', logout.includes('revokeSessionByToken(token)') && logout.includes('buildClearSessionCookieHeader()')],
  ['New identity lifecycle regression test is in static verification', pkg.scripts['verify:static'].includes('test-run341-identity-lifecycle.mjs')],
]
let failed = 0
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`)
  if (!ok) failed += 1
}
console.log(`RUN588 Phase 2 closeout + Phase 3 identity: ${checks.length - failed}/${checks.length}`)
if (failed) process.exit(1)
