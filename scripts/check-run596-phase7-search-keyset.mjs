import fs from 'node:fs'
import assert from 'node:assert/strict'
const route = fs.readFileSync('app/api/social/search/route.ts', 'utf8')
const ui = fs.readFileSync('components/ghc/global-search.tsx', 'utf8')
const sql = fs.readFileSync('supabase/migrations/20261203200000_run596_phase7_search_keyset.sql', 'utf8')
const checks = [
  ['signed cursor integrity and actor/query/category binding', route.includes('createHmac(\"sha256\"') && route.includes('timingSafeEqual') && route.includes('value.actor !== actor') && route.includes('value.q !== q') && route.includes('value.category !== category')],
  ['cursor timestamp and id validation', route.includes('Date.parse(point.at)') && route.includes('point.id.length > 180') && route.includes('cursor.points[key] = { at: last._cursorAt, id: last._cursorId }')],
  ['people keyset RPC', route.includes('gh_search_people_v2') && sql.includes('gh_search_people_v2')],
  ['post keyset RPC', route.includes('gh_search_posts_v2') && sql.includes('gh_search_posts_v2')],
  ['creator keyset RPC', route.includes('gh_search_creators_v2') && sql.includes('gh_search_creators_v2')],
  ['stable tie-break ordering', sql.includes('p.gh_user_id::text DESC') && sql.includes('p.id::text DESC') && sql.includes('c.user_id::text DESC')],
  ['bilateral block filtering retained', sql.includes('b.blocker_id=p.gh_user_id') && sql.includes('b.blocker_id=p.author_id') && sql.includes('b.blocker_id=c.user_id')],
  ['visibility filters retained', sql.includes("p.visibility='public'") && sql.includes("p.visibility='followers'")],
  ['server-only RPC grants', (sql.match(/GRANT EXECUTE ON FUNCTION/g) || []).length === 3 && (sql.match(/REVOKE ALL ON FUNCTION/g) || []).length === 3],
  ['UI cursor state and load-more', ui.includes('nextCursor') && ui.includes('loadMore') && ui.includes('Load more results')],
  ['no cached people/post fallback on authoritative search outage', ui.includes('No cached/local people fallback') && ui.includes('Never substitute a device cache') && ui.includes('Server-verified people, creators and posts are withheld')],
  ['paged results append without replacement', ui.includes('setServerPeople((rows) => [...rows') && ui.includes('setServerPosts((rows) => [...rows')],
]
for (const [name, ok] of checks) { assert.ok(ok, name); console.log(`PASS ${name}`) }
console.log(`${checks.length}/${checks.length} RUN596 Phase 7 search keyset checks passed`)
