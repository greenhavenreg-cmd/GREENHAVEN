#!/usr/bin/env node
/** RUN700: source-level controls for the current six-plan workstream. Live evidence is documented separately. */
import { readFileSync, readdirSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const parity = JSON.parse(read('config/release-parity.json'))
const mainnetContract = JSON.parse(read('config/mainnet-release-contract.json'))
const status = JSON.parse(read('config/release-plan-status.json'))
const definitions = JSON.parse(read('config/release-plan-definitions.json'))
const migrationPolicy = JSON.parse(read('config/migration-reconciliation-policy.json'))
const mainnet = read('config/mainnet.env.example')
const releaseMainnet = read('release/mainnet/.env.example')
const testnet = read('config/testnet.env.example')
const ci = read('.github/workflows/ci.yml')
const depCi = read('.github/workflows/dependency-security.yml')
const scripts = pkg.scripts ?? {}
const migrationFiles = readdirSync('supabase/migrations').filter((name) => name.endsWith('.sql'))
const checks = []
const add = (name, ok) => { checks.push(Boolean(ok)); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`) }
const plan = (n) => status.plans.find((p) => p.number === n)
add('candidate package, lockfile and in-app version agree', pkg.version === '0.338.280' && lock.version === pkg.version && lock.packages?.['']?.version === pkg.version && read('lib/app-release.ts').includes(`APP_RELEASE_VERSION = "${pkg.version}"`))
add('release parity and Mainnet contract identify RUN700 and the same product version', parity.releaseTrain === 'RUN700' && parity.releaseId === 'RUN700' && parity.productVersion === pkg.version && mainnetContract.releaseTrain === 'RUN700' && mainnetContract.releaseId === 'RUN700' && mainnetContract.productVersion === pkg.version)
add('Node 24.15.0 is pinned by nvmrc and all CI workflows', read('.nvmrc').trim() === '24.15.0' && [ci, depCi].every((x) => x.includes('node-version: 24.15.0') && x.includes("process.versions.node !== '24.15.0'")))
add('CI is read-only, does not persist checkout credentials and installs from lockfile', ci.includes('permissions:\n  contents: read') && ci.includes('persist-credentials: false') && ci.includes('npm ci --legacy-peer-deps'))
add('all six plan definitions and statuses align with the current user numbering', definitions.plans.length === 6 && status.plans.length === 6 && definitions.plans.every((p, i) => p.number === i + 1 && status.plans[i].number === p.number && status.plans[i].name === p.name))
add('Plan 1 release-control acceptance remains explicitly open pending exact-candidate CI and rollback evidence', plan(1)?.name === 'Project truth and release control' && plan(1)?.status === 'IN_PROGRESS' && plan(1)?.blockers?.length > 0)
add('Plan 2 existing patch is integrated in this candidate with route-level regression wired', plan(2)?.status === 'CLOSED' && testnet.includes('PI_A2U_TESTNET_ONLY=true') && scripts['verify:static']?.includes('test-run695-mainnet-route-rpc-isolation.mjs') && scripts['prebuild:checks']?.includes('test-run695-mainnet-route-rpc-isolation.mjs'))
add('Mainnet templates are byte-identical and exclude Testnet-only A2U and wallet-unlock flags', mainnet === releaseMainnet && !/^(PI_A2U_TESTNET_ONLY|GHC_TESTNET_UNLOCK|NEXT_PUBLIC_GHC_TESTNET_UNLOCK)=/m.test(mainnet))
add('Mainnet financial execution remains explicitly fail-closed', ['PI_A2U_MAINNET_APPROVED=0','PI_A2U_OUTGOING_WALLET_APPROVED=0','PI_A2U_ENABLED=0','PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0','PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0','PI_EARNINGS_AUTO_EXECUTE=false','GHC_WITHDRAWALS_ENABLED=false','GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED=false','PAYSTACK_TRANSFERS_ENABLED=false','PAYSTACK_LIVE_TRANSFERS_APPROVED=false'].every((x) => mainnet.split(/\r?\n/).includes(x)))
add('production purity guard is wired into static and prebuild checks', ['verify:static','prebuild:checks'].every((k) => scripts[k]?.includes('check-run697-production-env-purity.mjs') && scripts[k]?.includes('test-run697-production-env-purity.mjs')))
add('source migration inventory remains 277 files and migration apply order retains Mainnet-only hold', migrationFiles.length === 277 && read('supabase/TESTNET_APPLY_ORDER.md').includes('20261211220000_run684_mainnet_atomic_pi_marketplace.sql') && read('supabase/TESTNET_APPLY_ORDER.md').includes('MAINNET_ONLY'))
add('migration reconciliation tooling is fail-closed and RUN679 source absence is explicitly recorded', migrationPolicy.environments.testnet.projectRef === 'jhlsjnmfpakvibuuoygx' && migrationPolicy.environments.mainnet.projectRef === 'zvxymzwahfafeuyxvpzz' && migrationPolicy.knownRemoteRecords.some((x) => x.version === '20261211215020' && x.sourceFile === null && x.disposition === 'SOURCE_SQL_MISSING_DO_NOT_REPLAY') && scripts['verify:static']?.includes('test-run700-migration-reconciler.mjs') && scripts['prebuild:checks']?.includes('test-run700-migration-reconciler.mjs'))
add('Plan 3 and Plan 4 remain open while live environment/schema and migration rehearsals are unresolved', plan(3)?.status === 'PARTIALLY_IMPLEMENTED' && plan(3)?.blockers?.length > 0 && plan(4)?.status === 'IN_PROGRESS' && plan(4)?.blockers?.length > 0)
add('Plan 5 remains open and Plan 6 packager requires Plans 1–5 to close', plan(5)?.status === 'IN_PROGRESS' && status.releasePolicy.requiredClosedPlans.join(',') === '1,2,3,4,5' && scripts['package:release']?.includes('package-run699-release.mjs'))
add('Mainnet remains unapproved and no live mutation, migration, deployment, push or merge is claimed', status.releasePolicy.mainnetApproval === 'NOT_APPROVED' && status.releasePolicy.databaseMigrationsApplied === false && status.releasePolicy.deploymentPerformed === false && status.releasePolicy.githubPushOrMergePerformed === false)
const passed = checks.filter(Boolean).length
console.log(`\nRUN700 Plans 1–4 source reconciliation: ${passed}/${checks.length} passed`)
if (passed !== checks.length) process.exit(1)
