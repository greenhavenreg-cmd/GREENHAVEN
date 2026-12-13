import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
const route=read('app/api/productivity/milestones/route.ts'),sql=read('docs/database-proposals/RUN637_PRODUCTIVITY_PROJECT_MILESTONES.sql'),ui=read('components/ghc/productivity-workspace.tsx')
const checks=[
 ['milestone API authenticates each request',/resolveAuthenticatedUser\(request\.headers\)/.test(route)],
 ['milestone API requires Productivity Pro entitlement',/hasPremiumServiceEntitlement\(auth\.userId, "productivity_workspace"\)/.test(route)],
 ['milestone API uses durable fail-closed throttling',/onUnavailable: "deny"/.test(route)],
 ['all reads validate project ownership',/ownedProject\(projectId, gateResult\.auth\.userId\)/.test(route)],
 ['milestone creation validates project UUID and title',/UUID\.test\(projectId\)/.test(route)&&/title\.length < 2/.test(route)],
 ['milestone creation bounds due dates',/1095 \* 86400_000/.test(route)],
 ['milestone updates are scoped to owner',/id=eq\.\$\{encodeURIComponent\(id\)\}&owner_id=eq\.\$\{encodeURIComponent\(gateResult\.auth\.userId\)\}/.test(route)],
 ['milestone statuses are allow-listed',/planned.*in_progress.*at_risk.*done/.test(route)],
 ['completion timestamp is synchronized with done state',/patch\.completed_at = body\.status === "done"/.test(route)],
 ['delete is owner-scoped',/gh_productivity_milestones\?id=eq\.\$\{encodeURIComponent\(id\)\}&owner_id=eq\./.test(route)],
 ['database enforces project-owner composite relationship',/foreign key \(owner_id, project_id\)/i.test(sql)&&/references public\.gh_productivity_projects\(owner_id, id\)/i.test(sql)],
 ['database validates milestone status and text bounds',/char_length\(title\) between 2 and 140/i.test(sql)&&/status in \('planned','in_progress','at_risk','done'\)/i.test(sql)],
 ['database enforces completion consistency',/\(status = 'done'\) = \(completed_at is not null\)/i.test(sql)],
 ['database enables RLS and restricts direct client grants',/enable row level security/i.test(sql)&&/revoke all .* from anon, authenticated/i.test(sql)&&/grant select, insert, update, delete .* to service_role/i.test(sql)],
 ['database has owner-project due-date indexes',/owner_project_due_idx/i.test(sql)],
 ['UI exposes project milestone panel and creation',/Project milestones/.test(ui)&&/addMilestone/.test(ui)],
 ['UI exposes milestone status lifecycle and deletion',/updateMilestone/.test(ui)&&/deleteMilestone/.test(ui)&&/at_risk/.test(ui)],
 ['UI keeps milestone selection project-scoped',/openMilestones\(p\.id\)/.test(ui)&&/selectedProject/.test(ui)],
 ['release version advanced',read('lib/app-release.ts').includes(JSON.parse(read('package.json')).version)&&JSON.parse(read('package-lock.json')).version===JSON.parse(read('package.json')).version]
]
let failed=0;for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++}console.log(`${checks.length-failed}/${checks.length} RUN637 checks passed`);if(failed)process.exit(1)
