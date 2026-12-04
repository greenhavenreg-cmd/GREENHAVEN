import fs from 'node:fs'

const route = fs.readFileSync('app/api/admin/treasury/cases/route.ts', 'utf8')
const page = fs.readFileSync('app/admin/treasury/page.tsx', 'utf8')
const auditActor = fs.readFileSync('lib/server/security/operator-audit-actor.ts', 'utf8')
const assertions = [
  ['treasury case route imports the canonical server audit principal', /OPERATOR_KEY_AUDIT_ACTOR/.test(route)],
  ['treasury case writes use the server audit principal', /actor:\s*OPERATOR_KEY_AUDIT_ACTOR/.test(route)],
  ['treasury case route does not read caller actor identity', !/text\(body\.actor/.test(route) && !/actor\s*=\s*text\(body\.actor/.test(route)],
  ['treasury case route still requires operator-key authorization', /operatorDiagnosticsAuthorized\(request\)/.test(route)],
  ['treasury case route keeps no-store response policy', /Cache-Control.*private, no-store/.test(route)],
  ['operator audit principal explicitly documents shared-key limitation', /not an individual/.test(auditActor)],
  ['treasury UI no longer accepts a typed operator identity', !/Operator identifier|setActor|value=\{actor\}/.test(page)],
  ['treasury UI submits case mutations without actor claims', !/JSON\.stringify\(\{[^}]*\bactor\b/.test(page)],
  ['treasury UI explains server-assigned audit identity', /Audit actor is assigned by the server/.test(page)],
  ['status changes and case creation use the same authenticated route', /\/api\/admin\/treasury\/cases/.test(page)],
]
let failed = 0
for (const [label, ok] of assertions) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`)
  if (!ok) failed++
}
console.log(`RUN600 Phase 9 operator audit identity: ${assertions.length - failed}/${assertions.length}`)
if (failed) process.exit(1)
