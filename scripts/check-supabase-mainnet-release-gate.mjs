#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const read = (path) => readFileSync(path, 'utf8')
const policy = JSON.parse(read('config/migration-reconciliation-policy.json'))
const contract = JSON.parse(read('config/mainnet-release-contract.json'))
const plan = JSON.parse(read('supabase/MAINNET-MIGRATION-PLAN-RUN684.json'))
const mainnetFiles = readdirSync('supabase/migrations-mainnet').filter((name) => name.endsWith('.sql')).sort()
const sourceRows = read('MIGRATION-SOURCE-MANIFEST.csv').trim().split(/\r?\n/).slice(1)
const overlayRows = read('supabase/MAINNET-MIGRATION-REVIEW-RUN684-2026-12-11.csv').trim().split(/\r?\n/).slice(1)
const run679 = policy.knownRemoteRecords.find((row) => row.environment === 'mainnet' && row.version === '20261211215020')
const run684 = plan.newMainnetOnlyMigration
assert.equal(contract.profile, 'mainnet')
assert.equal(plan.databaseProjectRef, 'zvxymzwahfafeuyxvpzz')
assert.equal(policy.environments.mainnet.projectRef, 'zvxymzwahfafeuyxvpzz')
assert.equal(contract.migrationPolicy.automaticApply, false)
assert.equal(contract.mainnetRestrictions.automaticMigrationApplication, false)
assert.equal(plan.automaticApply, false)
assert.equal(plan.productionMigrationExecution, 'BLOCKED_PENDING_OWNER_APPROVAL_AND_REHEARSAL')
assert.equal(plan.observedLiveHistory.rows, 127)
assert.equal(plan.observedLiveHistory.unmatchedRows, 125)
assert.equal(sourceRows.length, 279)
assert.equal(overlayRows.length, 279)
assert.equal(mainnetFiles.length, 1)
assert.equal(mainnetFiles[0], '20261211220000_run684_mainnet_atomic_pi_marketplace.sql')
assert.equal(run684.status, 'HOLD_FOR_DISPOSABLE_PG17_REHEARSAL')
assert.equal(run684.notApplied, true)
assert.equal(run679?.sourceFile, null)
assert.equal(run679?.disposition, 'SOURCE_SQL_MISSING_DO_NOT_REPLAY')
const run684Overlay = overlayRows.find((line) => line.startsWith(`${mainnetFiles[0]},`))
assert.match(run684Overlay || '', /MAINNET_ONLY,HOLD_FOR_DISPOSABLE_PG17_REHEARSAL/)
for (const name of ['20261212170000_run701_pi_subscription_service_631.sql','20261212180000_run702_testnet_schema_reconciliation.sql']) {
  const row = overlayRows.find((line) => line.startsWith(`${name},`))
  assert.match(row || '', /EXCLUDE_FROM_MAINNET_CANDIDATE/)
}
console.log('PASS Mainnet migration release gate remains source-only, isolated, manually gated and NOT APPROVED.')
console.log('PASS Mainnet RUN684 remains held; RUN679 remains source-missing/non-replayable; no Mainnet database connection or migration execution is permitted.')
