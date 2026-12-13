import fs from 'node:fs'
import assert from 'node:assert/strict'
const sql = fs.readFileSync('supabase/migrations/20261203210000_run597_search_mute_privacy.sql','utf8')
const checks = [
  ['people search excludes users muted by the authenticated actor', /m\.muter_id=trim\(coalesce\(p_actor_id,''\)\) AND m\.muted_id=p\.gh_user_id/.test(sql)],
  ['post and video search exclude muted authors', /m\.muter_id=trim\(coalesce\(p_actor_id,''\)\) AND m\.muted_id=p\.author_id/.test(sql)],
  ['creator search excludes muted creators', /m\.muter_id=trim\(coalesce\(p_actor_id,''\)\) AND m\.muted_id=c\.user_id/.test(sql)],
  ['bilateral block filters remain in all three search sources', (sql.match(/public\.ghc_user_blocks/g)||[]).length >= 3],
  ['existing public/follower post visibility remains enforced', sql.includes("p.visibility='public'") && sql.includes("p.visibility='followers'")],
  ['RPC execute remains service-role-only', (sql.match(/GRANT EXECUTE ON FUNCTION/g)||[]).length===3 && (sql.match(/REVOKE ALL ON FUNCTION/g)||[]).length===3],
  ['all three v2 RPC definitions are replaced additively', ['gh_search_people_v2','gh_search_posts_v2','gh_search_creators_v2'].every(n=>sql.includes(`CREATE OR REPLACE FUNCTION public.${n}`))],
]
for (const [name,ok] of checks) { assert.ok(ok,name); console.log(`PASS ${name}`) }
console.log(`${checks.length}/${checks.length} RUN597 search mute privacy checks passed`)
