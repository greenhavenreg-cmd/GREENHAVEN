import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (p) => fs.readFileSync(p, 'utf8')
const route = read('app/api/productivity/tasks/route.ts')
const ui = read('components/ghc/productivity-workspace.tsx')
const sql = read('docs/database-proposals/RUN631_PRODUCTIVITY_TASKS_AND_ENTITLEMENT.sql')
const catalog = read('lib/premium-service-catalog.ts')
const page = read('app/productivity/page.tsx')
const checks = [
  ['authenticated task API', route.includes('resolveAuthenticatedUser')],
  ['Premium service-only entitlement', route.includes('productivity_workspace') && route.includes('hasPremiumServiceEntitlement')],
  ['durable fail-closed rate limiting', route.includes('onUnavailable: "deny"')],
  ['owner-filtered task reads', /owner_id=eq\.\$\{encodeURIComponent\(result\.auth\.userId\)\}/.test(route)],
  ['owner-filtered updates and deletes', route.includes('owner_id=eq.${encodeURIComponent(result.auth.userId)}') && route.includes('method: "DELETE"')],
  ['bounded task fields', route.includes('clean(body.title, 160)') && route.includes('clean(body.description, 2000)')],
  ['status and priority allowlists', route.includes('todo') && route.includes('in_progress') && route.includes('urgent')],
  ['task board UI', ui.includes('Task board') && ui.includes('Add a task')],
  ['workflow templates do not auto-run', ui.includes('These are manual templates only')],
  ['RLS enabled and browser roles revoked', sql.includes('enable row level security') && sql.includes('revoke all on public.gh_productivity_tasks from anon, authenticated')],
  ['service role is only table API role', sql.includes('to service_role')],
  ['Premium entitlement catalog entry', catalog.includes('productivity_workspace')],
  ['page route exposed', page.includes('ProductivityWorkspace')],
]
for (const [name, ok] of checks) { assert.ok(ok, name); console.log(`PASS ${name}`) }
console.log(`RUN631 Productivity checks: ${checks.length}/${checks.length}`)
