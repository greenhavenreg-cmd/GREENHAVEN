import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
const route=read('app/api/productivity/dependencies/route.ts'),ui=read('components/ghc/productivity-workspace.tsx'),sql=read('docs/database-proposals/RUN636_PRODUCTIVITY_TASK_DEPENDENCIES.sql')
const checks=[
 ['dependency endpoints authenticate users',/resolveAuthenticatedUser/.test(route)],
 ['dependency endpoints require premium entitlement',/hasPremiumServiceEntitlement\(auth\.userId, "productivity_workspace"\)/.test(route)],
 ['durable throttling fails closed',/onUnavailable: "deny"/.test(route)],
 ['task IDs are UUID validated',/UUID\.test\(taskId\)/.test(route)&&/UUID\.test\(dependsOnTaskId\)/.test(route)],
 ['both tasks must belong to owner',/Promise\.all\(\[ownedTask\(taskId, g\.auth\.userId\), ownedTask\(dependsOnTaskId, g\.auth\.userId\)\]\)/.test(route)],
 ['self dependencies rejected',/taskId === dependsOnTaskId/.test(route)],
 ['transitive cycles rejected',/DEPENDENCY_CYCLE/.test(route)&&/while \(stack\.length\)/.test(route)],
 ['dependency graph traversal bounded',/seen\.size > 5000/.test(route)],
 ['dependency reads owner scoped',/owner_id=eq\.\$\{encodeURIComponent\(g\.auth\.userId\)\}/.test(route)],
 ['duplicate edge inserts are idempotent',/resolution=ignore-duplicates/.test(route)],
 ['deletes are scoped to owner and parent task',/id=eq\.\$\{encodeURIComponent\(id\)\}&task_id=eq\.\$\{encodeURIComponent\(taskId\)\}&owner_id=eq\./.test(route)],
 ['database prevents self edges and duplicates',/check \(task_id <> depends_on_task_id\)/i.test(sql)&&/unique \(owner_id, task_id, depends_on_task_id\)/i.test(sql)],
 ['database enables RLS and restricts grants',/enable row level security/i.test(sql)&&/revoke all .* from anon, authenticated/i.test(sql)&&/grant select, insert, delete .* to service_role/i.test(sql)],
 ['database composite foreign keys enforce same-owner task links',/foreign key \(owner_id, task_id\)/i.test(sql)&&/foreign key \(owner_id, depends_on_task_id\)/i.test(sql)],
 ['database trigger prevents concurrent dependency cycles',/pg_advisory_xact_lock/.test(sql)&&/gh_productivity_task_dependency_cycle_guard/.test(sql)&&/PRODUCTIVITY_DEPENDENCY_CYCLE/.test(sql)],
 ['UI exposes dependency management',/Task dependencies/.test(ui)&&/Add prerequisite/.test(ui)&&/removeDependency/.test(ui)],
 ['UI explains cycle protection',/Circular dependencies are rejected/.test(ui)],
 ['release version advanced',read('lib/app-release.ts').includes(JSON.parse(read('package.json')).version)]
]
let failed=0;for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++}console.log(`${checks.length-failed}/${checks.length} RUN636 checks passed`);if(failed)process.exit(1)
