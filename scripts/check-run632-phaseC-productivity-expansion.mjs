import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (p) => fs.readFileSync(p, 'utf8')
const route = read('app/api/productivity/workflows/route.ts')
const tasks = read('app/api/productivity/tasks/route.ts')
const ui = read('components/ghc/productivity-workspace.tsx')
const sql = read('docs/database-proposals/RUN632_PRODUCTIVITY_AUTOMATION_WORKFLOWS.sql')
const release = read('lib/app-release.ts')
const checks = [
  ['workflow API authenticates every request', route.includes('resolveAuthenticatedUser')],
  ['workflow API requires Productivity Pro entitlement', route.includes('hasPremiumServiceEntitlement') && route.includes('productivity_workspace')],
  ['workflow API uses durable fail-closed throttling', route.includes('onUnavailable: "deny"')],
  ['workflow reads are owner-scoped', route.includes('owner_id=eq.${encodeURIComponent(result.auth.userId)}')],
  ['workflow writes are owner-scoped', route.includes('owner_id: result.auth.userId') && route.includes('owner_id=eq.${encodeURIComponent(result.auth.userId)}')],
  ['workflow payload and step counts are bounded', route.includes('readBoundedJson(request, 12 * 1024)') && route.includes('value.length > 12')],
  ['workflow steps are manual-only', route.includes('mode: "manual"')],
  ['workflow state cannot activate execution', route.includes('body.status !== "draft" && body.status !== "paused"')],
  ['task API accepts bounded due dates', tasks.includes('body.dueAt') && tasks.includes('730 * 86400_000')],
  ['calendar view displays dated tasks', ui.includes('Deadline calendar') && ui.includes('dated.map')],
  ['project workstreams group task labels', ui.includes('Project portfolio') && ui.includes('project_label?.trim().toLowerCase()===p.name.trim().toLowerCase()')],
  ['automation templates are explicitly manual', ui.includes('These are manual templates only') && ui.includes('Workflow cloud storage is not active yet')],
  ['workflow CRUD uses API', ui.includes('/api/productivity/workflows')],
  ['workflow table has RLS and no browser grants', sql.includes('gh_productivity_workflows enable row level security') && sql.includes('revoke all on public.gh_productivity_workflows from anon, authenticated')],
  ['workflow table grants service role only', sql.includes('on public.gh_productivity_workflows to service_role')],
  ['release version advanced', release.includes(JSON.parse(read('package.json')).version)],
]
for (const [name, ok] of checks) { assert.ok(ok, name); console.log(`PASS ${name}`) }
console.log(`RUN632 Phase C expansion checks: ${checks.length}/${checks.length}`)
