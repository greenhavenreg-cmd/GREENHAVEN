#!/usr/bin/env node
/** RUN440 runtime regression: concurrent session rotation and durable-read fail-closed behavior. */
import assert from 'node:assert/strict'

// Vercel injects VERCEL_ENV=production into Production builds. This test must
// exercise the non-production in-memory test adapter, not inherit deployment
// markers from the build worker. Production durability is asserted separately.
for (const name of [
  'VERCEL_ENV',
  'GHC_ENV',
  'SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'DATABASE_URL',
  'SUPABASE_DB_URL',
]) {
  delete process.env[name]
}

const sessionStore = await import('../lib/server/identity/session-store.ts')
const {
  _resetSessionStoreForTests,
  createSession,
  listSessionsForUser,
  revokeSessionByIdForUser,
  rotateSession,
  validateSession,
} = sessionStore

// Keep the production fail-closed boundary covered: no in-memory session may
// be issued when a production process has no privileged durable database.
process.env.NODE_ENV = 'production'
_resetSessionStoreForTests()
await assert.rejects(
  createSession({ ghUserId: 'gh-run440-production-no-db', userAgent: 'GreenHaven Test Browser' }),
  { message: 'SESSION_DURABILITY_UNAVAILABLE' },
)

// Test mode is explicitly isolated from Vercel/GHC production deployment flags.
process.env.NODE_ENV = 'test'
_resetSessionStoreForTests()
const issued = await createSession({ ghUserId: 'gh-run440-race', userAgent: 'GreenHaven Test Browser' })
const rotations = await Promise.all([
  rotateSession({ rawToken: issued.rawToken, userAgent: 'GreenHaven Test Browser' }),
  rotateSession({ rawToken: issued.rawToken, userAgent: 'GreenHaven Test Browser' }),
])
assert.equal(rotations.filter(Boolean).length, 1, 'exactly one concurrent rotation must win')
assert.equal(await validateSession(issued.rawToken, { touch: false }), null, 'old token must be invalidated')
const winner = rotations.find(Boolean)
assert.ok(winner, 'winning rotation must return its replacement token')
assert.equal((await validateSession(winner.rawToken, { touch: false }))?.id, issued.record.id, 'winning replacement token must validate')
assert.equal((await validateSession(winner.rawToken, { touch: false }))?.ghUserId, issued.record.ghUserId, 'rotation must preserve the canonical account principal')

// A configured durable store that cannot be read is not an empty session list.
const originalFetch = globalThis.fetch
process.env.SUPABASE_URL = 'https://supabase.invalid'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'run440-test-only'
globalThis.fetch = async () => new Response(JSON.stringify({ message: 'unavailable' }), { status: 503 })
await assert.rejects(listSessionsForUser('gh-run440-outage'), { message: 'SESSION_STORE_UNAVAILABLE' })
await assert.rejects(revokeSessionByIdForUser('gh-run440-outage', 'missing-session'), { message: 'SESSION_STORE_UNAVAILABLE' })
if (originalFetch) globalThis.fetch = originalFetch
else delete globalThis.fetch
_resetSessionStoreForTests()
console.log('PASS — RUN440 session rotation, production durability boundary and durable-read failure runtime (8 assertions)')
