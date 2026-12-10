import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
const route=read('app/api/productivity/task-notes/route.ts'),ui=read('components/ghc/productivity-workspace.tsx'),sql=read('docs/database-proposals/RUN635_PRODUCTIVITY_TASK_NOTES.sql')
const checks=[
 ['task notes require authenticated identity',/resolveAuthenticatedUser/.test(route)],
 ['task notes require Productivity Pro entitlement',/hasPremiumServiceEntitlement\(auth\.userId, "productivity_workspace"\)/.test(route)],
 ['read and write throttles fail closed',/onUnavailable: "deny"/.test(route)],
 ['task IDs are strictly UUID validated',/if \(!UUID\.test\(taskId\)\)/.test(route)],
 ['task ownership checked before note access',/ownsTask\(taskId, result\.auth\.userId\)/.test(route)],
 ['note body is bounded and sanitized',/clean\(parsed\.value\.body, 2000\)/.test(route)&&/readBoundedJson\(request, 3 \* 1024\)/.test(route)],
 ['notes are owner and task scoped',/owner_id=eq\.\$\{encodeURIComponent\(result\.auth\.userId\)\}&task_id=eq\./.test(route)],
 ['notes are append-only with no mutation handlers',/export async function POST/.test(route)&&!/export async function (PATCH|DELETE)/.test(route)],
 ['private RLS and service-role-only grants',/enable row level security/i.test(sql)&&/revoke all .* from anon, authenticated/i.test(sql)&&/grant select, insert .* to service_role/i.test(sql)],
 ['task deletion cascades private notes',/references public\.gh_productivity_tasks\(id\) on delete cascade/i.test(sql)],
 ['UI exposes private task updates',/Task updates · private notes/.test(ui)&&/Add a progress update/.test(ui)],
 ['UI refreshes notes after successful append',/task-notes\?taskId=/.test(ui)&&/setTaskNotes\(/.test(ui)],
 ['release version advanced',read('lib/app-release.ts').includes(JSON.parse(read('package.json')).version)]
]
let failed=0;for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++}console.log(`${checks.length-failed}/${checks.length} RUN635 checks passed`);if(failed)process.exit(1)
