#!/usr/bin/env node
/** RUN698 Plan 5: verify that the repository's full acceptance pipeline is present and fail-closed. */
import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const pkg = JSON.parse(read('package.json'))
const ci = read('.github/workflows/ci.yml')
const security = read('.github/workflows/dependency-security.yml')
const staticSuite = pkg.scripts['verify:static'] ?? ''
const prebuild = pkg.scripts['prebuild:checks'] ?? ''
const checks = []
const check = (name, ok) => { checks.push(Boolean(ok)); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`) }
check('CI pins the exact supported Node.js 24.15.0 runtime in both jobs', (ci.match(/node-version: 24\.15\.0/g) ?? []).length === 2 && (ci.match(/process\.versions\.node !== '24\.15\.0'/g) ?? []).length === 2)
check('CI uses read-only repository permissions and checkout credentials are not persisted', /permissions:\s*contents: read/.test(ci) && (ci.match(/persist-credentials: false/g) ?? []).length === 2)
check('CI validates dependency lock integrity before each clean install', (ci.match(/check-dependency-lock-integrity\.mjs/g) ?? []).length === 2 && (ci.match(/npm ci --legacy-peer-deps/g) ?? []).length === 2)
check('Merge-conflict marker guard runs before dependency-lock parsing in both CI jobs and the dependency audit', (ci.match(/check-no-merge-conflict-markers\.mjs/g) ?? []).length === 2 && (security.match(/check-no-merge-conflict-markers\.mjs/g) ?? []).length === 1 && ci.indexOf('check-no-merge-conflict-markers.mjs') < ci.indexOf('check-dependency-lock-integrity.mjs') && security.indexOf('check-no-merge-conflict-markers.mjs') < security.indexOf('check-dependency-lock-integrity.mjs'))
check('Static and prebuild suites run the merge-conflict regression before other project checks', [staticSuite,prebuild].every((s) => s.startsWith('node scripts/check-no-merge-conflict-markers.mjs && node scripts/test-no-merge-conflict-markers.mjs && ')))
check('Static CI runs the complete repository verification command', /npm run verify:static/.test(ci))
check('Static CI independently verifies RLS coverage and SECURITY DEFINER ACL source', /check-database-rls-coverage\.mjs/.test(ci) && /check-security-definer-acl\.mjs/.test(ci))
check('Build CI runs TypeScript, ESLint, production safety scan and Next.js build', ['npm run typecheck','npm run lint','npm run test:safety','npm run build'].every((x) => ci.includes(x)))
check('Static and prebuild suites require RUN697 environment purity regression', [staticSuite,prebuild].every((s) => s.includes('check-run697-production-env-purity.mjs') && s.includes('test-run697-production-env-purity.mjs')))
check('Static and prebuild suites require RUN695 route-level Mainnet RPC isolation regression', [staticSuite,prebuild].every((s) => s.includes('test-run695-mainnet-route-rpc-isolation.mjs')))
check('Static and prebuild suites require RUN698 Plan 5 verification contract', [staticSuite,prebuild].every((s) => s.includes('check-run698-plan5-verification.mjs') && s.includes('test-run698-plan5-verification.mjs')))
check('Dependency security workflow audits the committed lockfile and blocks any known vulnerability', /npm audit --json/.test(security) && /if \(total > 0\)/.test(security) && /npm ci --legacy-peer-deps/.test(security))
check('CI preserves Next.js diagnostics when the production build fails', /upload-artifact/.test(ci) && /\.next\/diagnostics/.test(ci))
check('CI is wired to pull requests and pushes targeting Testnet', /pull_request:[\s\S]*branches: \[main, master, testnet\]/.test(ci) && /push:[\s\S]*branches: \[main, master, testnet\]/.test(ci))
check('CI does not run database migrations, mutate Vercel configuration, or deploy production', !/supabase db push|supabase migration repair|vercel deploy|vercel env add/i.test(ci))
check('Mainnet remains unapproved and financial execution remains disabled in canonical contract', read('docs/releases/RUN697-PLANS1-4-RECONCILIATION-2026-12-12.md').includes('Mainnet approval:** NOT APPROVED') && /PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0/.test(read('config/mainnet.env.example')))
const failed = checks.filter((ok) => !ok).length
console.log(`\nRUN698 Plan 5 CI acceptance contract: ${checks.length-failed}/${checks.length} passed`)
if (failed) process.exit(1)
