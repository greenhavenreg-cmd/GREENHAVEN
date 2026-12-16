import fs from 'node:fs'
import assert from 'node:assert/strict'

const read = (path) => fs.readFileSync(path, 'utf8')
const generator = read('scripts/audit-migration-structure.mjs')
const hygiene = read('scripts/check-doc-hygiene.mjs')
const index = read('docs/INDEX.md')
const report = read('docs/backend/RUN667-COMPREHENSIVE-BACKEND-REVIEW-2026-12-09.md')
const staleHold = read('app/api/economy/maintenance/release-stale-holds/route.ts')
const pkg = JSON.parse(read('package.json'))
const checks = [
  [!generator.includes("const date = '2026-11-09'") && generator.includes("new Date().toISOString().slice(0, 10)"), 'migration structural audit uses the current UTC date instead of a stale hard-coded date'],
  [generator.includes("join(root, 'docs', 'backend')") && generator.includes('mkdirSync(outDir, { recursive: true })'), 'migration audit artifacts are isolated under docs/backend'],
  [generator.includes('const pkg = JSON.parse') && generator.includes('**Source release:** ${pkg.version}'), 'migration audit report records the actual package version'],
  [generator.includes('const inventoryName = `MIGRATION-STRUCTURAL-INVENTORY-${date}.csv`') && generator.includes('const reportName = `PHASE-2-MIGRATION-STRUCTURAL-AUDIT-${date}.md`'), 'migration audit artifacts are date-stamped and do not overwrite historical baseline reports'],
  [hygiene.includes('docs/backend/RUN667-COMPREHENSIVE-BACKEND-REVIEW-2026-12-09.md') && hygiene.includes('generatedMigrationAudit'), 'documentation hygiene explicitly recognizes current audit reports and generated migration inventories'],
  [index.includes('RUN667 comprehensive backend review') && index.includes('backend/RUN667-COMPREHENSIVE-BACKEND-REVIEW-2026-12-09.md'), 'documentation index points to the latest backend review'],
  [report.includes('No database migration was applied') && report.includes('Node 24.15.0'), 'review report preserves database and runtime verification limits'],
  [/^PI_A2U_TESTNET_ONLY=true$/m.test(read('config/testnet-payments.env.example')) && /^PI_A2U_ENABLED=false$/m.test(read('config/testnet-payments.env.example')) && /^PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=false$/m.test(read('config/testnet-payments.env.example')) && /^PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=false$/m.test(read('config/testnet-payments.env.example')) && /^PI_EARNINGS_AUTO_EXECUTE=false$/m.test(read('config/testnet-payments.env.example')), 'Testnet outbound Pi payout requests and execution remain disabled while unattended execution remains disabled'],
  [['prebuild:checks','pretypecheck','verify:static'].every((key) => pkg.scripts[key].includes('check-run667-backend-review.mjs')), 'RUN667 backend review contract is registered in all release verification gates'],
  [staleHold.includes('function isTestnetFinancialCleanupRuntime') && staleHold.includes('network === "testnet" && vercelEnvironment !== "production"') && staleHold.includes('if (testnetFinancialCleanupEnabled)') && staleHold.includes('Testnet-only financial cleanup skipped'), 'Testnet-only stale financial cleanup is isolated from Mainnet'],
  [staleHold.includes('settleMaturedRewards(dryRun)') && staleHold.indexOf('settleMaturedRewards(dryRun)') > staleHold.indexOf('if (testnetFinancialCleanupEnabled)'), 'matured daily-claim settlement runs independently of Testnet-only financial cleanup'],
]
for (const [ok, label] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); assert.ok(ok, label) }
console.log(`RUN667 backend review contract: ${checks.length}/${checks.length} passed`)
