#!/usr/bin/env node
/** RUN698 regression: guard the acceptance contract against common CI weakening. */
import { readFileSync } from 'node:fs'
const ci = readFileSync('.github/workflows/ci.yml','utf8')
const security = readFileSync('.github/workflows/dependency-security.yml','utf8')
const assertions = [
  ['exact Node 24.15.0 remains pinned', ci.includes('node-version: 24.15.0')],
  ['both jobs assert exact Node version', (ci.match(/process\.versions\.node !== '24\.15\.0'/g) ?? []).length === 2],
  ['repository token is not persisted', (ci.match(/persist-credentials: false/g) ?? []).length === 2],
  ['static verification is mandatory', ci.includes('npm run verify:static')],
  ['typecheck is mandatory', ci.includes('npm run typecheck')],
  ['lint is mandatory', ci.includes('npm run lint')],
  ['production safety scan is mandatory', ci.includes('npm run test:safety')],
  ['production build is mandatory', ci.includes('npm run build')],
  ['RLS source coverage is mandatory', ci.includes('check-database-rls-coverage.mjs')],
  ['security-definer ACL audit is mandatory', ci.includes('check-security-definer-acl.mjs')],
  ['dependency audit rejects nonzero findings', security.includes('if (total > 0)')],
  ['merge-conflict guard runs before lock parsing in both CI jobs and dependency audit', (ci.match(/check-no-merge-conflict-markers\.mjs/g) ?? []).length === 2 && (security.match(/check-no-merge-conflict-markers\.mjs/g) ?? []).length === 1 && ci.indexOf('check-no-merge-conflict-markers.mjs') < ci.indexOf('check-dependency-lock-integrity.mjs') && security.indexOf('check-no-merge-conflict-markers.mjs') < security.indexOf('check-dependency-lock-integrity.mjs')],
  ['static and prebuild gates begin with conflict scan and its regression', ['verify:static','prebuild:checks'].every((key) => { const pkg = JSON.parse(readFileSync('package.json','utf8')); return pkg.scripts[key].startsWith('node scripts/check-no-merge-conflict-markers.mjs && node scripts/test-no-merge-conflict-markers.mjs && ') })],
  ['workflow retains read-only content permission', /permissions:\s*contents: read/.test(ci)],
]
for (const [name, ok] of assertions) console.log(`${ok?'PASS':'FAIL'} ${name}`)
const failed=assertions.filter(([,ok])=>!ok).length
console.log(`RUN698 CI regression: ${assertions.length-failed}/${assertions.length} passed`)
if(failed) process.exit(1)
