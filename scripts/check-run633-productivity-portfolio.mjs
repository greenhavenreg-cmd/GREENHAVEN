import fs from 'node:fs'
import path from 'node:path'
const read=(p)=>fs.readFileSync(path.join(process.cwd(),p),'utf8')
const checks=[
 ['owner-scoped project API',/owner_id=eq\./.test(read('app/api/productivity/projects/route.ts'))],
 ['Premium entitlement gate',/hasPremiumServiceEntitlement/.test(read('app/api/productivity/projects/route.ts'))],
 ['durable fail-closed throttling',/onUnavailable:\s*"deny"/.test(read('app/api/productivity/projects/route.ts'))],
 ['project lifecycle statuses',/active.*paused.*completed.*archived/.test(read('app/api/productivity/projects/route.ts'))],
 ['analytics owner scoping',/gh_productivity_tasks\?owner_id=eq\./.test(read('app/api/productivity/analytics/route.ts'))],
 ['bounded analytics task scan',/limit=1000/.test(read('app/api/productivity/analytics/route.ts'))],
 ['CSV formula injection guard',/\^\[=\+\\-@/.test(read('app/api/productivity/export/route.ts'))],
 ['private export cache policy',/private, no-store/.test(read('app/api/productivity/export/route.ts'))],
 ['RLS enabled for project table',/enable row level security/i.test(read('docs/database-proposals/RUN633_PRODUCTIVITY_PROJECT_PORTFOLIO.sql'))],
 ['browser table privileges revoked',/revoke all.*anon, authenticated/is.test(read('docs/database-proposals/RUN633_PRODUCTIVITY_PROJECT_PORTFOLIO.sql'))],
 ['service role only database grants',/grant select, insert, update, delete.*service_role/is.test(read('docs/database-proposals/RUN633_PRODUCTIVITY_PROJECT_PORTFOLIO.sql'))],
 ['portfolio UI and project creation',/Project portfolio/.test(read('components/ghc/productivity-workspace.tsx'))],
 ['insights dashboard and CSV export',/Productivity intelligence/.test(read('components/ghc/productivity-workspace.tsx')) && /api\/productivity\/export/.test(read('components/ghc/productivity-workspace.tsx'))],
]
let failed=0
for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++}
console.log(`${checks.length-failed}/${checks.length} RUN633 checks passed`)
if(failed)process.exit(1)
