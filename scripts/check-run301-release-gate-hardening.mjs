#!/usr/bin/env node
/** Run #301: independent, network-free release metadata and safety regression gate. */
import { readFileSync, existsSync } from 'node:fs'
import { readProjectDoc } from './lib/read-project-doc.mjs'
const read = (path) => readFileSync(path, 'utf8')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const version = pkg.version
const truth = read('docs/PROJECT_TRUTH.md')
const readme = read('README.md')
const acceptance = read('docs/CURRENT_BUILD_CONTEXT.md')
const phase12 = read('docs/SOURCE_OF_TRUTH.md')
const phase24 = read('scripts/check-phase24-release-review.mjs')
const worklogPath = `docs/UPGRADE-WORKLOG-${version}.md`
const worklog = readProjectDoc(worklogPath)
const manifest = read('VERIFIED_MANIFEST.txt')
const workflows = read('.github/workflows/ci.yml')
const currentCandidate = acceptance.match(/\*{0,2}Current review candidate:\*{0,2}\s*(RUN\d+)\s*\(`([^`]+)`\)/i)
const sourceCandidate = phase12.match(/^# SOURCE OF TRUTH \u2014 (RUN\d+)\b.*candidate/im)
const checks = [
  ['package version is a semantic release', /^\d+\.\d+\.\d+$/.test(version)],
  ['lockfile version matches package', lock.version === version],
  ['lockfile root version matches package', lock.packages?.['']?.version === version],
  ['README identifies current baseline', readme.includes(`Current source version:** \`${version}\``)],
  ['project truth identifies current baseline', truth.includes(`Current source version:** \`${version}\``)],
  ['current build context identifies the package-matched candidate and accepted baseline', acceptance.includes(`Current source version:** \`${version}\``) && currentCandidate?.[1] === sourceCandidate?.[1] && currentCandidate?.[2] === version && acceptance.includes('RUN547')],
  ['source-of-truth retains inherited RUN642 social integrity work', phase12.includes('RUN642') && phase12.includes('docs/RUN642-COMMUNITY-AND-SOCIAL-INTEGRITY-2026-12-07.md')],
  ['source-of-truth identifies current baseline', phase12.includes(`Current source version:** \`${version}\``) && phase12.includes('RUN547')],
  ['source-of-truth documents current RUN645 economic increment', phase12.includes('RUN645') && phase12.includes('docs/UPGRADE-WORKLOG-0.338.258.md')],
  ['production release remains blocked', /NOT APPROVED/i.test(phase12)],
  ['current versioned worklog exists', worklog.length > 0],
  ['current worklog records its source-only scope and preserves payout safeguards', worklog.includes('## Scope') && /does not change runtime payment behavior/i.test(worklog) && /Pi withdrawals remain disabled/i.test(worklog) && /No Mainnet Portal exposure/i.test(worklog) && /Supabase migration.*not performed or approved/i.test(worklog)],
  ['worklog records candidate status and outstanding verification limits', /source-only candidate/i.test(worklog) && /Full 663-check Vercel prebuild suite: not yet verified/i.test(worklog) && /Node 24\.15\.0 verification remains separate/i.test(worklog) && /not a build-certified or deployment-approved release/i.test(worklog)],
  ['worklog records required Node runtime', /Node(?:\.js)? 24\.15\.(?:0|x)/.test(worklog)],
  ['Phase 24 checks current acceptance metadata', phase24.includes('Phase 1–12 acceptance')],
  ['Phase 24 checks current versioned worklog', phase24.includes('current worklog')],
  ['verified migration manifest matches current package', manifest.includes(`project_version=${version}`)],
  ['CI contents permission remains read-only', /permissions:\s*\n\s+contents:\s*read/m.test(workflows)],
  ['CI does not apply Supabase migrations', !/supabase\s+db\s+push/i.test(workflows)],
  ['CI does not deploy Vercel production', !/vercel\s+(?:deploy\s+)?--prod\b/i.test(workflows)],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} Run #301: ${label}`); if (!ok) failed++ }
console.log(`\nRun #301 release-gate hardening: ${checks.length - failed}/${checks.length} passed; ${failed} failed.`)
if (failed) process.exit(1)
