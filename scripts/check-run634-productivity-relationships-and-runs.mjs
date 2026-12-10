import fs from 'node:fs'
import path from 'node:path'
const read=(p)=>fs.readFileSync(path.join(process.cwd(),p),'utf8')
const task=read('app/api/productivity/tasks/route.ts'), ui=read('components/ghc/productivity-workspace.tsx'), runs=read('app/api/productivity/workflow-runs/route.ts'), sql=read('docs/database-proposals/RUN634_PRODUCTIVITY_RELATIONSHIPS_AND_RUN_HISTORY.sql')
const checks=[
 ['task reads include stable project foreign key',/select=id,title,description,status,priority,due_at,project_id,project_label/.test(task)],
 ['project assignment validates UUID and owner',/INVALID_PROJECT_ID/.test(task)&&/gh_productivity_projects\?id=eq\..*owner_id=eq\./.test(task)],
 ['legacy project label remains preserved',/project_label: projectName/.test(task)&&/project_label/.test(sql)],
 ['project delete uses non-destructive SET NULL',/on delete set null/i.test(sql)],
 ['safe unique-name legacy backfill',/having count\(\*\) = 1/i.test(sql)],
 ['task project index added',/owner_project_id_status_idx/.test(sql)],
 ['manual run API is authenticated and premium gated',/resolveAuthenticatedUser/.test(runs)&&/hasPremiumServiceEntitlement/.test(runs)],
 ['manual run endpoint rate limits fail closed',/onUnavailable:\s*"deny"/.test(runs)],
 ['workflow ownership checked before recording',/gh_productivity_workflows\?id=eq\..*owner_id=eq\./.test(runs)],
 ['run request idempotency enforced',/on_conflict=owner_id,request_key/.test(runs)&&/resolution=ignore-duplicates/.test(runs)&&/IDEMPOTENCY_KEY_REUSED/.test(runs)],
 ['run history is owner scoped',/gh_productivity_workflow_runs\?owner_id=eq\./.test(runs)],
 ['run history RLS and service role grants',/enable row level security/i.test(sql)&&/grant select, insert on public\.gh_productivity_workflow_runs to service_role/i.test(sql)],
 ['UI uses project selector with real IDs',/projectId:projectLabel/.test(ui)&&/value=\{p\.id\}/.test(ui)],
 ['UI offers manual completion with explicit confirmation',/recordWorkflowRun/.test(ui)&&/Mark the manual checklist/.test(ui)],
 ['UI displays recent manual run history',/Recent manual run history/.test(ui)&&/workflowRuns\.slice\(0,12\)/.test(ui)],
 ['no automated external execution enabled',/no background trigger, external message, payment, publishing/.test(ui)&&/audit ledger only/i.test(sql)],
 ['release version advanced',read('lib/app-release.ts').includes(JSON.parse(read('package.json')).version)]
]
let failed=0; for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++}
console.log(`${checks.length-failed}/${checks.length} RUN634 checks passed`); if(failed)process.exit(1)
