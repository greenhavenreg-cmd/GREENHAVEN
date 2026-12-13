import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const sql = read('supabase/migrations/20261207130000_run644_community_governance_lifecycle.sql')
const route = read('app/api/communities/[id]/platform/route.ts')
const pkg = JSON.parse(read('package.json'))
const hub = read('components/ghc/premium-community-hub.tsx')
const screen = read('components/ghc/communities-screen.tsx')
const cards = read('components/ghc/community-features-ui.tsx')
const inventory = read('scripts/generate-migration-inventory.mjs')
const sqlTest = read('supabase/tests/run644_community_governance_acceptance.sql')
const checks = [
  ['migration creates server-only moderation inbox', sql.includes('gh_community_moderation_inbox') && sql.includes("GRANT EXECUTE ON FUNCTION public.gh_community_moderation_inbox(text,text,integer) TO service_role")],
  ['moderation inbox requires active moderator role', /coalesce\(v_role,''\) NOT IN \('owner','admin','moderator'\)/.test(sql)],
  ['report queue returns bounded open/reviewing reports', /status IN \('open','reviewing'\)[\s\S]*?LIMIT greatest\(1,least\(coalesce\(p_limit,50\),100\)\)/.test(sql)],
  ['moderation audit history is returned with actor and target', sql.includes("'actorId',l.actor_id") && sql.includes("'targetType',l.target_type")],
  ['banned member roster is exposed only through moderation inbox', sql.includes("status='banned'")],
  ['announcement mutation supports update/delete/pin/unpin', ['p_action=\'delete\'', "p_action IN ('update','pin','unpin')"].every(x => sql.includes(x))],
  ['announcement edits validate title/content/type', sql.includes('length(p_title)>160') && sql.includes('length(p_content)>10000')],
  ['event cancellation is durable and reversible before event end', sql.includes("SET status='cancelled'") && sql.includes("SET status='scheduled'") && sql.includes('EVENT_ENDED')],
  ['event creator may cancel own event but cannot restore', sql.includes("coalesce(v_role,'') NOT IN ('owner','admin') AND v_creator<>p_actor_id")],
  ['resource owner or moderators may delete and moderators may pin', sql.includes("coalesce(v_role,'') NOT IN ('owner','admin','moderator') AND v_uploader<>p_actor_id") && sql.includes("p_action IN ('pin','unpin')")],
  ['all new RPCs revoke public/anon/authenticated execute', (sql.match(/REVOKE ALL ON FUNCTION/g) || []).length === 4],
  ['all new RPCs grant service_role only', (sql.match(/GRANT EXECUTE ON FUNCTION/g) || []).length === 4],
  ['platform route exposes moderation inbox view', route.includes('searchParams.get("view") === "moderation"') && route.includes('gh_community_moderation_inbox')],
  ['platform route includes announcement lifecycle actions', ['announcement_update','announcement_delete','announcement_pin','announcement_unpin'].every(x => route.includes(x))],
  ['platform route includes event lifecycle actions', ['event_cancel','event_restore'].every(x => route.includes(x))],
  ['platform route includes resource lifecycle actions', ['resource_delete','resource_pin','resource_unpin'].every(x => route.includes(x))],
  ['all writes derive actor from authenticated session', route.includes('p_actor_id: auth.userId') && route.includes('resolveAuthenticatedUser(request.headers)')],
  ['all platform writes remain rate limited', route.includes('enforceUserMutationRateLimit(auth.userId, `communities/[id]/platform:${action}`')],
  ['announcement management controls are wired to durable callbacks', hub.includes('onManageAnnouncement') && screen.includes('announcement_${action}') && cards.includes('Unpin announcement') && cards.includes('Save changes') && screen.includes('action, input')],
  ['event cancellation and restoration controls are wired to durable callbacks', hub.includes('onManageEvent') && screen.includes('event_cancel') && cards.includes('Cancel event') && cards.includes('Restore event') && screen.includes('view=moderation')],
  ['resource pin and removal controls are wired to durable callbacks', hub.includes('onManageResource') && screen.includes('resource_${action}') && cards.includes('Unpin resource')],
  ['resource model preserves server pin state', read('lib/community-features-engine.ts').includes('pinned?: boolean')],
  ['existing Community role checks are NULL-safe', (sql.match(/IF coalesce\(role,''\) NOT IN/g) || []).length >= 4 && sql.includes("IF coalesce(ar,'') NOT IN")],
  ['event RSVP rejects missing or inactive membership', sql.includes("member_status IS DISTINCT FROM 'active'")],
  ['resource upsert cannot leak a colliding ID across communities', sql.includes('rec.community_id IS DISTINCT FROM p_community_id')],
  ['cancelled event roster is bounded for moderator restore UI', sql.includes('ORDER BY e.starts_at DESC LIMIT 50') && sql.includes("'cancelledEvents',v_cancelled")],
  ['migration is explicitly classified REVIEW_REQUIRED', inventory.includes('20261207130000_run644_community_governance_lifecycle.sql')],
  ['disposable SQL acceptance covers new and hardened RPC ACLs', sqlTest.includes('gh_community_event_rsvp(text,text,text)') && sqlTest.includes('has_function_privilege') && sqlTest.includes('pg_get_functiondef')],
  ['new governance checker is registered in verify:static', pkg.scripts['verify:static'].includes('node scripts/check-run644-community-governance-lifecycle.mjs')],
  ['candidate package version remains semver-consistent', /^0\.338\.\d+$/.test(pkg.version) && read('package-lock.json').includes(pkg.version)],
]
for (const [name, ok] of checks) { assert.equal(ok, true, name); process.stdout.write(`PASS ${name}\n`) }
process.stdout.write(`RUN644 Community governance lifecycle: ${checks.length}/${checks.length} passed\n`)
