#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const read = (path) => readFileSync(path, 'utf8')
const policy = JSON.parse(read('config/migration-reconciliation-policy.json'))
const contract = JSON.parse(read('config/mainnet-release-contract.json'))
const releaseContract = JSON.parse(read('release/mainnet/release-contract.json'))
const packageJson = JSON.parse(read('package.json'))
const plan = JSON.parse(read('supabase/MAINNET-MIGRATION-PLAN-RUN684.json'))
const mainnetFiles = readdirSync('supabase/migrations-mainnet').filter((name) => name.endsWith('.sql')).sort()
const sourceRows = read('MIGRATION-SOURCE-MANIFEST.csv').trim().split(/\r?\n/).slice(1)
const overlayRows = read('supabase/MAINNET-MIGRATION-REVIEW-RUN684-2026-12-11.csv').trim().split(/\r?\n/).slice(1)
const run679 = policy.knownRemoteRecords.find((row) => row.environment === 'mainnet' && row.version === '20261211215020')
const run684 = plan.newMainnetOnlyMigration
const run733 = policy.knownRemoteRecords.find((row) => row.environment === 'mainnet' && row.version === '20261214194142')
const run734 = policy.knownRemoteRecords.find((row) => row.environment === 'mainnet' && row.version === '20261214202239')
<<<<<<< HEAD
const run737 = policy.knownRemoteRecords.find((row) => row.environment === 'testnet' && row.version === '20261215164503')
const run739 = policy.knownRemoteRecords.find((row) => row.environment === 'testnet' && row.version === '20261215170935')
const run744 = policy.knownRemoteRecords.find((row) => row.environment === 'testnet' && row.version === '20261216031219')
const run33517 = policy.knownRemoteRecords.find((row) => row.environment === 'testnet' && row.version === '20261216033517')
=======
const run735 = policy.knownRemoteRecords.find((row) => row.environment === 'mainnet' && row.version === '20261214231038')
const run736 = policy.knownRemoteRecords.find((row) => row.environment === 'mainnet' && row.version === '20261214231349')
const run738 = policy.knownRemoteRecords.find((row) => row.environment === 'mainnet' && row.version === '20261215164546')
const run742 = policy.knownRemoteRecords.find((row) => row.environment === 'mainnet' && row.version === '20261216025908')
const run743 = policy.knownRemoteRecords.find((row) => row.environment === 'mainnet' && row.version === '20261216031034')
const profileMediaHistory = policy.knownRemoteRecords.find((row) => row.environment === 'mainnet' && row.version === '20261216080734')
>>>>>>> 141106ae367eede1215316f0f70be2f9b8d2bcd0
assert.equal(contract.profile, 'mainnet')
assert.equal(releaseContract.releaseId, contract.releaseId)
assert.equal(releaseContract.productVersion, packageJson.version)
assert.equal(releaseContract.migrationPolicy.liveHistoryRowsObserved, 136)
assert.equal(releaseContract.migrationPolicy.exactSourceSha256Matches, 2)
assert.equal(releaseContract.migrationPolicy.normalizedSqlCandidateRows, 7)
<<<<<<< HEAD
=======
assert.equal(contract.migrationPolicy.normalizedSqlCandidateRows, 7)
assert.equal(contract.migrationPolicy.unresolvedAfterNormalizedCandidateReview, 120)
assert.equal(releaseContract.migrationPolicy.unresolvedAfterNormalizedCandidateReview, 120)
assert.equal(releaseContract.migrationPolicy.unresolvedAfterNormalizedCandidateReview, releaseContract.migrationPolicy.unmatchedLiveHistoryRows - releaseContract.migrationPolicy.normalizedSqlCandidateRows)
>>>>>>> 141106ae367eede1215316f0f70be2f9b8d2bcd0
assert.equal(plan.databaseProjectRef, 'zvxymzwahfafeuyxvpzz')
assert.equal(policy.environments.mainnet.projectRef, 'zvxymzwahfafeuyxvpzz')
assert.equal(contract.migrationPolicy.automaticApply, false)
assert.equal(contract.mainnetRestrictions.automaticMigrationApplication, false)
assert.equal(plan.automaticApply, false)
assert.equal(plan.productionMigrationExecution, 'BLOCKED_PENDING_OWNER_APPROVAL_AND_REHEARSAL')
assert.equal(plan.observedLiveHistory.rows, 136)
assert.equal(plan.observedLiveHistory.unmatchedRows, 127)
<<<<<<< HEAD
assert.equal(sourceRows.length, 291)
assert.equal(overlayRows.length, 285)
assert.equal(mainnetFiles.length, 3)
assert.deepEqual(mainnetFiles, ['20261211220000_run684_mainnet_atomic_pi_marketplace.sql', '20261214194142_run733_mainnet_community_media_directory_contract.sql', '20261214202239_run734_mainnet_daily_claim_v12_enablement.sql'])
=======
assert.equal(sourceRows.length, 287)
assert.equal(overlayRows.length, 287)
assert.equal(mainnetFiles.length, 11)
assert.deepEqual(mainnetFiles, [
  '20261211220000_run684_mainnet_atomic_pi_marketplace.sql',
  '20261214194142_run733_mainnet_community_media_directory_contract.sql',
  '20261214202239_run734_mainnet_daily_claim_v12_enablement.sql',
  '20261215090000_run735_mainnet_daily_claim_identity_eligibility.sql',
  '20261215093000_run736_mainnet_daily_claim_pending_response_contract.sql',
  '20261215170000_run738_mainnet_premium_service_subscriptions.sql',
  '20261215210000_run740_mainnet_curation_voting_pipeline.sql',
  '20261215220000_run741_mainnet_referral_attribution_foundation.sql',
  '20261216025908_run742_mainnet_premium_curation_collections.sql',
  '20261216031034_run743_mainnet_referral_rls_and_fk_perf.sql',
  '20261216080734_gh_profile_media_history_authorization.sql',
])
>>>>>>> 141106ae367eede1215316f0f70be2f9b8d2bcd0
assert.equal(run684.status, 'HOLD_FOR_DISPOSABLE_PG17_REHEARSAL')
assert.equal(run684.notApplied, true)
assert.equal(run679?.sourceFile, null)
assert.equal(run679?.disposition, 'SOURCE_SQL_MISSING_DO_NOT_REPLAY')
assert.equal(run733?.name, 'run733_mainnet_community_media_directory_contract')
assert.equal(run733?.sourceFile, '20261214194142_run733_mainnet_community_media_directory_contract.sql')
assert.equal(run733?.disposition, 'EXACT_MAINNET_SOURCE_APPLIED')
const run733Overlay = overlayRows.find((line) => line.startsWith('20261214194142_run733_mainnet_community_media_directory_contract.sql,'))
assert.match(run733Overlay || '', /MAINNET_ONLY,APPLIED_MAINNET_EXACT_SOURCE/)
assert.equal(run734?.name, 'run734_mainnet_daily_claim_v12_enablement')
assert.equal(run734?.sourceFile, '20261214202239_run734_mainnet_daily_claim_v12_enablement.sql')
assert.equal(run734?.disposition, 'EXACT_MAINNET_SOURCE_APPLIED')
<<<<<<< HEAD
assert.equal(run737?.name, 'run737_testnet_daily_claim_identity_pending_contract')
assert.equal(run737?.sourceFile, '20261215100000_run737_testnet_daily_claim_identity_pending_contract.sql')
assert.equal(run737?.disposition, 'EXACT_TESTNET_SOURCE_APPLIED')
assert.equal(run739?.name, 'run739_testnet_curation_reward_issuance_guard')
assert.equal(run739?.sourceFile, '20261215180000_run739_testnet_curation_reward_issuance_guard.sql')
assert.equal(run739?.disposition, 'EXACT_TESTNET_SOURCE_APPLIED')
assert.equal(run744?.name, 'run744_testnet_premium_curation_post_fk_index')
assert.equal(run744?.sourceFile, '20261216031219_run744_testnet_premium_curation_post_fk_index.sql')
assert.equal(run744?.disposition, 'EXACT_TESTNET_SOURCE_APPLIED')
assert.equal(run33517?.name, 'testnet_messaging_conversation_service_role_write_grants')
assert.equal(run33517?.sourceFile, '20261216033517_testnet_messaging_conversation_service_role_write_grants.sql')
assert.equal(run33517?.disposition, 'EXACT_TESTNET_SOURCE_APPLIED')
assert.deepEqual(policy.mainnetOnlyFiles, mainnetFiles)
const overlayNames = new Set(overlayRows.map((line) => line.split(',')[0]))
const testnetOnlyFiles = [
  '20261215100000_run737_testnet_daily_claim_identity_pending_contract.sql',
  '20261215180000_run739_testnet_curation_reward_issuance_guard.sql',
  '20261216031219_run744_testnet_premium_curation_post_fk_index.sql',
  '20261216033517_testnet_messaging_conversation_service_role_write_grants.sql',
  '20261216080719_gh_profile_media_history_authorization.sql',
  '20261216080909_gh_profile_media_privacy_alignment.sql',
]
for (const name of testnetOnlyFiles) {
  assert.ok(sourceRows.some((line) => line.startsWith(name + ',')), name + ' must remain in the Testnet source inventory')
  assert.ok(!overlayNames.has(name), name + ' must never enter the Mainnet migration review overlay')
}
assert.ok(sourceRows.every((line) => overlayNames.has(line.split(',')[0]) || testnetOnlyFiles.includes(line.split(',')[0])), 'every source migration must be classified for Mainnet or explicitly excluded as Testnet-only')
=======
assert.equal(run735?.name, 'run735_daily_claim_identity_eligibility')
assert.equal(run735?.sourceFile, '20261215090000_run735_mainnet_daily_claim_identity_eligibility.sql')
assert.equal(run735?.disposition, 'EXACT_MAINNET_SOURCE_APPLIED')
assert.equal(run736?.name, 'run736_daily_claim_pending_response_contract')
assert.equal(run736?.sourceFile, '20261215093000_run736_mainnet_daily_claim_pending_response_contract.sql')
assert.equal(run736?.disposition, 'EXACT_MAINNET_SOURCE_APPLIED')
assert.equal(run738?.name, 'run738_mainnet_premium_service_subscriptions')
assert.equal(run738?.sourceFile, '20261215170000_run738_mainnet_premium_service_subscriptions.sql')
assert.equal(run738?.disposition, 'EXACT_MAINNET_SOURCE_APPLIED')
assert.equal(run742?.name, 'run742_mainnet_premium_curation_collections')
assert.equal(run742?.sourceFile, '20261216025908_run742_mainnet_premium_curation_collections.sql')
assert.equal(run742?.disposition, 'EXACT_MAINNET_SOURCE_APPLIED')
assert.equal(run743?.name, 'run743_mainnet_referral_rls_and_fk_perf')
assert.equal(run743?.sourceFile, '20261216031034_run743_mainnet_referral_rls_and_fk_perf.sql')
assert.equal(run743?.disposition, 'EXACT_MAINNET_SOURCE_APPLIED')
assert.equal(profileMediaHistory?.sourceFile, '20261216080734_gh_profile_media_history_authorization.sql')
assert.equal(profileMediaHistory?.disposition, 'EXACT_MAINNET_SOURCE_APPLIED')
assert.deepEqual(policy.mainnetOnlyFiles, mainnetFiles)
const overlayNames = new Set(overlayRows.map((line) => line.split(',')[0]))
assert.ok(sourceRows.every((line) => overlayNames.has(line.split(',')[0])), 'every Mainnet source migration must have a review overlay classification')
for (const name of [
  '20261215090000_run735_mainnet_daily_claim_identity_eligibility.sql',
  '20261215093000_run736_mainnet_daily_claim_pending_response_contract.sql',
  '20261215170000_run738_mainnet_premium_service_subscriptions.sql',
  '20261215210000_run740_mainnet_curation_voting_pipeline.sql',
  '20261215220000_run741_mainnet_referral_attribution_foundation.sql',
  '20261216025908_run742_mainnet_premium_curation_collections.sql',
  '20261216031034_run743_mainnet_referral_rls_and_fk_perf.sql',
]) {
  const row = overlayRows.find((line) => line.startsWith(name + ','))
  assert.match(row || '', /MAINNET_ONLY,APPLIED_MAINNET_EXACT_SOURCE/)
}
const run740 = policy.knownRemoteRecords.find((row) => row.environment === 'mainnet' && row.version === '20261215171614')
assert.equal(run740?.name, 'run740_mainnet_curation_voting_pipeline')
assert.equal(run740?.sourceFile, '20261215210000_run740_mainnet_curation_voting_pipeline.sql')
assert.equal(run740?.disposition, 'EXACT_MAINNET_SOURCE_APPLIED')
const run741 = policy.knownRemoteRecords.find((row) => row.environment === 'mainnet' && row.version === '20261215171741')
assert.equal(run741?.name, 'run741_mainnet_referral_attribution_foundation')
assert.equal(run741?.sourceFile, '20261215220000_run741_mainnet_referral_attribution_foundation.sql')
assert.equal(run741?.disposition, 'EXACT_MAINNET_SOURCE_APPLIED')
assert.equal(contract.migrationPolicy.premiumSubscriptionsMigration.providerServiceId, '573')
>>>>>>> 141106ae367eede1215316f0f70be2f9b8d2bcd0
const run734Overlay = overlayRows.find((line) => line.startsWith('20261214202239_run734_mainnet_daily_claim_v12_enablement.sql,'))
assert.match(run734Overlay || '', /MAINNET_ONLY,APPLIED_MAINNET_EXACT_SOURCE/)
const run684Overlay = overlayRows.find((line) => line.startsWith(`${mainnetFiles[0]},`))
assert.match(run684Overlay || '', /MAINNET_ONLY,HOLD_FOR_DISPOSABLE_PG17_REHEARSAL/)
<<<<<<< HEAD
const profileAccessOverlay = overlayRows.find((line) => line.startsWith('20261214150000_profile_visibility_and_follow_integrity.sql,'))
assert.match(profileAccessOverlay || '', /REQUIRED,EXCLUDE_FROM_MAINNET_CANDIDATE/)
for (const name of ['20261212170000_run701_pi_subscription_service_631.sql','20261212180000_run702_testnet_schema_reconciliation.sql']) {
  const row = overlayRows.find((line) => line.startsWith(`${name},`))
  assert.match(row || '', /EXCLUDE_FROM_MAINNET_CANDIDATE/)
=======
for (const name of ['20261212170000_run701_pi_subscription_service_631.sql','20261212180000_run702_testnet_schema_reconciliation.sql','20261212190000_run701_platform_and_community_membership_statistics.sql','20261214150000_profile_visibility_and_follow_integrity.sql']) {
  assert.ok(!sourceRows.some((line) => line.startsWith(`${name},`)))
  assert.ok(!overlayRows.some((line) => line.startsWith(`${name},`)))
>>>>>>> 141106ae367eede1215316f0f70be2f9b8d2bcd0
}
console.log('PASS Mainnet migration release gate remains manually gated; historical unmatched migration rows remain unreconciled.')
console.log('PASS Mainnet RUN684 remains held; RUN679 remains source-missing/non-replayable; no older Mainnet migration is replayed or repaired.')
