#!/usr/bin/env node
/** RUN696: deterministic local contract for Plans 1–4; no network or database access. */
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'

const read = (path) => readFileSync(path, 'utf8')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const parity = JSON.parse(read('config/release-parity.json'))
const mainnetContract = JSON.parse(read('config/mainnet-release-contract.json'))
const checks = []
const check = (name, ok) => {
  checks.push({ name, ok: Boolean(ok) })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`)
}
const mainnet = read('config/mainnet.env.example')
const releaseMainnet = read('release/mainnet/.env.example')
const testnet = read('config/testnet.env.example')
const mainnetLines = new Set(mainnet.split(/\r?\n/))
const testnetLines = new Set(testnet.split(/\r?\n/))
const hasMainnet = (value) => mainnetLines.has(value)
const hasTestnet = (value) => testnetLines.has(value)
const testnetMigrationFiles = readdirSync('supabase/migrations').filter((name) => name.endsWith('.sql'))
const mainnetMigrationFiles = readdirSync('supabase/migrations-mainnet').filter((name) => name.endsWith('.sql'))
const migrationFiles = [...testnetMigrationFiles, ...mainnetMigrationFiles]
const migrationManifest = read('MIGRATION-SOURCE-MANIFEST.csv').trim().split(/\r?\n/)
const verifyScript = pkg.scripts['verify:static'] || ''
const prebuildScript = pkg.scripts['prebuild:checks'] || ''
const report = read('docs/releases/RUN696-PLANS1-4-RECONCILIATION-2026-12-12.md')
const releaseManifest = JSON.parse(read('RELEASE-SOURCE-MANIFEST.json'))
const checksumLines = read('SHA256SUMS.txt').trim().split(/\r?\n/)
const checksumEntries = checksumLines.map((line) => { const match = line.match(/^([a-f0-9]{64})\s+(.+)$/); return match ? { sha256: match[1], path: match[2].replace(/^\*/, '') } : null })
const checksumPaths = checksumEntries.filter(Boolean).map((item) => item.path)
const checksumByPath = new Map(checksumEntries.filter(Boolean).map((item) => [item.path, item.sha256]))
const releaseManifestPaths = (releaseManifest.files ?? []).map((item) => item.path)
const manifestChecksumCoverage = releaseManifest.files?.every((item) => checksumByPath.has(item.path)) === true
const checksumStructureValid = checksumEntries.every(Boolean) && checksumPaths.length === new Set(checksumPaths).size
const verifyPackageHashes = process.argv.includes('--verify-package-hashes')

check('package, lockfile and in-app release identity agree on the current patch version', /^0\.338\.\d+$/.test(pkg.version) && lock.version === pkg.version && lock.packages?.['']?.version === pkg.version && read('lib/app-release.ts').includes(`APP_RELEASE_VERSION = \"${pkg.version}\"`))
check('shared release and Mainnet contracts carry the same product version', parity.productVersion === pkg.version && mainnetContract.productVersion === pkg.version)
check('Mainnet canonical and release environment templates are byte-identical', mainnet === releaseMainnet)
check('Mainnet template explicitly selects Mainnet and production without sandbox', hasMainnet('PI_NETWORK=mainnet') && hasMainnet('NEXT_PUBLIC_PI_NETWORK=mainnet') && hasMainnet('PI_ENV=production') && hasMainnet('GHC_ENV=production') && hasMainnet('NEXT_PUBLIC_PI_SANDBOX=false'))
check('Mainnet templates exclude Testnet-only network and A2U switches', ![...mainnetLines].some((line) => /^(PI_A2U_TESTNET_ONLY|GHC_TESTNET_UNLOCK|NEXT_PUBLIC_GHC_TESTNET_UNLOCK)=/.test(line)))
check('Mainnet A2U, approval, withdrawal and payout execution remain fail-closed', ['PI_A2U_MAINNET_APPROVED=0','PI_A2U_OUTGOING_WALLET_APPROVED=0','PI_A2U_ENABLED=0','PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0','PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0','PI_EARNINGS_AUTO_EXECUTE=false','PI_EARNINGS_ADAPTERS_ENABLED=0','GHC_WITHDRAWALS_ENABLED=false','GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED=false','PAYSTACK_TRANSFERS_ENABLED=false','PAYSTACK_LIVE_TRANSFERS_APPROVED=false'].every(hasMainnet))
check('Testnet A2U scope is explicit while outbound transfers, payout requests and execution remain disabled', ['PI_A2U_TESTNET_ONLY=true','PI_A2U_ENABLED=false','PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=false','PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=false','PI_EARNINGS_AUTO_EXECUTE=false'].every(hasTestnet))
check('Mainnet secrets in the example remain blank and non-public', mainnet.split(/\r?\n/).filter((line) => /^(PI_API_KEY|PI_SERVER_API_KEY|PI_WALLET_PRIVATE_SEED|PI_EARNINGS_EXECUTOR_KEY|SUPABASE_SERVICE_ROLE_KEY|DATABASE_URL|SUPABASE_DB_URL|SUPABASE_JWT_SECRET|GHC_AUTH_JWT_SECRET|CRON_SECRET|GH_PIN_PROOF_SECRET)=/.test(line)).every((line) => line.endsWith('=')))
const migrationManifestNames = migrationManifest.slice(1).map((line) => line.split(',')[0])
const migrationManifestUnique = new Set(migrationManifestNames)
check('all environment-scoped SQL migration files are uniquely represented in the source manifest', migrationManifestNames.length === migrationManifestUnique.size && migrationFiles.every((file) => migrationManifestUnique.has(file)) && migrationManifest.length === migrationManifestNames.length + 1)
check('migration checklist explicitly states that source inventory is not remote application proof', /does \*\*not\*\* prove that any migration (?:is|has been) applied/i.test(read('docs/MIGRATION_CHECKLIST.md')))
check('RUN695 real route regression is wired into static verification and prebuild', verifyScript.includes('test-run695-mainnet-route-rpc-isolation.mjs') && prebuildScript.includes('test-run695-mainnet-route-rpc-isolation.mjs'))
check('RUN696 release evidence report preserves all four plan headings and no-apply boundary', ['Plan 1 — Environment and financial isolation','Plan 2 — Migration and database compatibility','Plan 3 — Full verification','Plan 4 — Release packaging'].every((heading) => report.includes(heading)) && /No Supabase migrations were applied/.test(report))
check('Plan 4 package identifies itself as a review candidate, not a production release', /REVIEW CANDIDATE — NOT PRODUCTION READY/.test(report) && /Not pushed, merged, production-certified/.test(report))
check('RUN697 production environment purity checker and regression are mandatory in static and prebuild gates', ['verify:static','prebuild:checks'].every((key) => pkg.scripts[key]?.includes('check-run697-production-env-purity.mjs') && pkg.scripts[key]?.includes('test-run697-production-env-purity.mjs')))
check('Plan 4 source manifest is structurally complete and every manifest path is represented in the checksum inventory', releaseManifest.files_included_in_manifest === releaseManifest.files?.length && releaseManifestPaths.length === new Set(releaseManifestPaths).size && checksumStructureValid && manifestChecksumCoverage)
const manifestHashesValid = !verifyPackageHashes || releaseManifest.files?.every((item) => { try { const bytes = readFileSync(item.path); return bytes.length === item.size_bytes && createHash('sha256').update(bytes).digest('hex') === item.sha256 } catch { return false } }) === true
check(verifyPackageHashes ? 'Plan 4 per-file SHA-256 manifest verifies every packaged source file' : 'Plan 4 per-file SHA-256 verification is correctly deferred until Plan 6 packaging', manifestHashesValid)
check('Plan 4 checksum inventory is unique, well-formed and covers the manifest while allowing audit-only extras', checksumStructureValid && checksumPaths.length >= releaseManifestPaths.length && manifestChecksumCoverage)

const failed = checks.filter((item) => !item.ok)
console.log(`\nRUN696 Plans 1–4 evidence contract: ${checks.length - failed.length}/${checks.length} passed`)
if (failed.length) process.exit(1)
