import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const dirs = [
  { path: 'supabase/migrations', absolute: join(root, 'supabase', 'migrations') },
  { path: 'supabase/migrations-mainnet', absolute: join(root, 'supabase', 'migrations-mainnet') },
]
const orderKey = (file) => {
  const date = (file.match(/^(\d{8})/) || [,'99999999'])[1]
  const digits = (file.match(/^(\d+)/) || [,''])[1]
  return `${date}-${digits.length > 8 ? '0' : '1'}-${digits}-${file}`
}
const actual = dirs.flatMap((dir) => readdirSync(dir.absolute)
  .filter((file) => file.endsWith('.sql'))
  .map((file) => ({ file, path: `${dir.path}/${file}`, absolute: join(dir.absolute, file) })))
  .sort((a, b) => orderKey(a.file).localeCompare(orderKey(b.file)))
const manifestPath = join(root, 'MIGRATION-SOURCE-MANIFEST.csv')
const lines = readFileSync(manifestPath, 'utf8').trim().split(/\r?\n/)
if (lines.shift() !== 'filename,classification,bytes') throw new Error('Migration source manifest header mismatch')
const rows = lines.map((line) => {
  const m = line.match(/^([^,]+),(REQUIRED|REQUIRES_APPROVAL|PROPOSAL|REVIEW_REQUIRED|MAINNET_ONLY),(\d+)$/)
  if (!m) throw new Error(`Invalid migration source manifest row: ${line}`)
  return m.slice(1)
})
if (rows.length !== actual.length) throw new Error(`Migration source manifest count ${rows.length} != combined SQL source count ${actual.length}`)
const classificationCounts = { REQUIRED: 0, REQUIRES_APPROVAL: 0, PROPOSAL: 0, REVIEW_REQUIRED: 0, MAINNET_ONLY: 0 }
const sourceClasses = new Map()
for (let i = 0; i < actual.length; i += 1) {
  const [name, classification, bytes] = rows[i]
  if (name !== actual[i].file) throw new Error(`Migration source manifest order/name mismatch at ${i + 1}: ${name} != ${actual[i].file}`)
  const size = String(statSync(actual[i].absolute).size)
  if (bytes !== size) throw new Error(`Migration source manifest byte mismatch for ${name}: ${bytes} != ${size}`)
  classificationCounts[classification] += 1
  sourceClasses.set(name, classification)
}
const verified = readFileSync(join(root, 'VERIFIED_MANIFEST.txt'), 'utf8')
const verifiedRows = [...verified.matchAll(/^\[(REQUIRED|REQUIRES_APPROVAL|PROPOSAL|REVIEW_REQUIRED|MAINNET_ONLY)\] size=\d+ path=(supabase\/(?:migrations|migrations-mainnet))\/([^\r\n]+)$/gm)]
if (verifiedRows.length !== actual.length) throw new Error(`Verified manifest has ${verifiedRows.length} classified migrations; expected ${actual.length}`)
for (const [, classification, directory, name] of verifiedRows) {
  if (sourceClasses.get(name) !== classification) throw new Error(`Classification drift for ${name}: CSV=${sourceClasses.get(name)}; verified manifest=${classification}`)
  const source = actual.find((item) => item.file === name)
  if (!source || source.path !== `${directory}/${name}`) throw new Error(`Environment path drift for ${name}: verified manifest=${directory}/${name}`)
}
const checklist = readFileSync(join(root, 'docs', 'MIGRATION_CHECKLIST.md'), 'utf8')
const expectedCountLine = `**Classification:** REQUIRED **${classificationCounts.REQUIRED}** · REQUIRES_APPROVAL **${classificationCounts.REQUIRES_APPROVAL}** · PROPOSAL **${classificationCounts.PROPOSAL}** · REVIEW_REQUIRED **${classificationCounts.REVIEW_REQUIRED}** · MAINNET_ONLY **${classificationCounts.MAINNET_ONLY}**`
if (!checklist.includes(expectedCountLine)) throw new Error('Migration checklist classification totals do not match the source manifest')
const applyGuide = readFileSync(join(root, 'supabase', 'TESTNET_APPLY_ORDER.md'), 'utf8')
const applyRows = [...applyGuide.matchAll(/^\| \d+ \| `([^`]+)` \| (REQUIRED|REQUIRES_APPROVAL|PROPOSAL|REVIEW_REQUIRED|MAINNET_ONLY) \| ([A-Z_]+) \|$/gm)]
if (applyRows.length !== actual.length) throw new Error(`Testnet apply guide has ${applyRows.length} entries; expected ${actual.length}`)
const appliedTestnetOnly = new Set([
  '20261110182120_community_chat_membership_revocation_and_reconciliation.sql',
  '20261110183004_community_server_filter_search_reconciliation.sql',
  '20261110185525_story_idempotent_create_and_owned_media_guard.sql',
  '20261110185528_story_read_path_and_viewer_roster_indexes.sql',
  '20261110190531_post_create_idempotent_owner_and_payload_guard.sql',
  '20261110193134_social_feed_profile_rpc_search_path_hardening.sql',
  '20261111064320_gh_direct_call_tables_foundation.sql',
  '20261122133100_gh_call_sessions_conversation_fk_index.sql',
  '20261111064321_call_pair_lock_order_and_retry_safety.sql',
  '20261111064446_call_expiry_sweeper_before_start.sql',
  '20261111064542_call_expiry_sweeper_pair_lock_order.sql',
  '20261116045934_pi_wallet_scope_consent_provider_address_discovery.sql',
  '20261116171144_gh_research_studio_public_forms.sql',
  '20261118033839_revoke_client_select_on_server_only_tables.sql',
  '20261118194252_testnet_a2u_network_fence.sql',
  '20261123145603_gh_identity_session_service_role_grants.sql',
  '20261124110000_run384_research_foreign_key_indexes.sql',
  '20261124120000_run384_server_rest_table_grants.sql',
  '20261124143000_run390_marketplace_membership_feed_read_grants.sql',
  '20261124150000_run388_research_atomic_schedule_quota.sql',
  '20261125120000_run396_pi_payout_history_rpc.sql',
  '20261125130000_run397_testnet_registration_bonus_100_pi.sql',
  '20261125150000_run405_registration_backfill_account_discovery.sql',
  '20261126090001_run429_durable_community_invitations.sql',
  '20261125140000_run397_referral_quality_caps_and_summary.sql',
  '20261125160000_run406_server_read_privilege_reconciliation.sql',
<<<<<<< HEAD
  '20261212170000_run701_pi_subscription_service_631.sql',
  '20261212180000_run702_testnet_schema_reconciliation.sql',
  '20261212190000_run701_platform_and_community_membership_statistics.sql',
  '20261124095500_run383_identity_privacy_service_role_grants.sql',
  '20261125130000_run397_testnet_registration_bonus_100_pi.sql',
  '20261125160000_run406_server_read_privilege_reconciliation.sql',
  '20261125140000_run397_referral_quality_caps_and_summary.sql',
  '20261125090000_run407_service_role_earnings_ledger_privileges.sql',
  '20261124110000_run384_research_foreign_key_indexes.sql',
  '20261124120000_run384_server_rest_table_grants.sql',
  '20261124143000_run390_marketplace_membership_feed_read_grants.sql',
  '20261124150000_run388_research_atomic_schedule_quota.sql',
  '20261125120000_run396_pi_payout_history_rpc.sql',
  '20261125150000_run405_registration_backfill_account_discovery.sql',
  '20261126090001_run429_durable_community_invitations.sql',
  '20261128150001_run517_preserve_first_payout_failure_code.sql',
  '20261128120001_run516_pi_earnings_end_execution_unstarted.sql',
  '20261129100001_run518_service_role_select_grants.sql',
  '20261129130001_platform_checkout_pi_internal_spend.sql',
  '20261129140001_platform_checkout_internal_refunds.sql',
  '20261201170300_run543_community_outgoing_join_requests.sql',
  '20261201170400_run544_durable_community_polls.sql',
  '20261202190000_run566_social_notification_keyset_pagination.sql',
  '20261203090001_gh_post_feed_view_counts.sql',
  '20261203100001_run573_engagement_roster_pagination.sql',
  '20261203110001_run574_unique_post_viewers.sql',
  '20261203190000_run594_atomic_matching_block_boundary.sql',
  '20261203200000_run596_phase7_search_keyset.sql',
  '20261203210000_run597_search_mute_privacy.sql',
  '20261203220000_run598_phase7_matching_transactional_outbox.sql',
  '20261207120000_run642_social_privacy_list_rpcs.sql',
  '20261207140000_run645_referral_attribution_concurrency.sql',
  '20261205100000_phaseA_premium_service_entitlements.sql',
  '20261205120000_phaseB_creator_research_premium_entitlements.sql',
  '20261204120000_run616_community_chat_membership_automation.sql',
  '20261207110000_run641_messaging_scheduler_expiry.sql',
  '20261214150000_profile_visibility_and_follow_integrity.sql',
  '20261214193426_run733_testnet_community_rpc_restore.sql',
  '20261216080719_gh_profile_media_history_authorization.sql',
  '20261216080909_gh_profile_media_privacy_alignment.sql',
  '20261215100000_run737_testnet_daily_claim_identity_pending_contract.sql',
  '20261215180000_run739_testnet_curation_reward_issuance_guard.sql',
  '20261216031219_run744_testnet_premium_curation_post_fk_index.sql',
  '20261216033517_testnet_messaging_conversation_service_role_write_grants.sql',
=======
  '20261214193426_run733_testnet_community_rpc_restore.sql',
>>>>>>> 141106ae367eede1215316f0f70be2f9b8d2bcd0
])
for (let i = 0; i < actual.length; i += 1) {
  const [, name, classification, action] = applyRows[i]
  const expectedAction = classification === 'MAINNET_ONLY' ? 'DO_NOT_APPLY_TESTNET' : appliedTestnetOnly.has(name) ? 'APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS' : name === '20261108120001_gh_community_server_filter_search.sql' ? 'SUPERSEDED_BY_COMMUNITY_SEARCH_TESTNET_PATCH_HOLD_OTHER_TARGETS' : classification === 'REQUIRED' ? 'REVIEW_THEN_APPLY' : classification === 'REQUIRES_APPROVAL' ? 'HOLD_APPROVAL' : classification === 'PROPOSAL' ? 'DO_NOT_APPLY' : 'HOLD_VALIDATION'
  if (name !== actual[i].file || classification !== sourceClasses.get(actual[i].file) || action !== expectedAction) {
    throw new Error(`Testnet apply guide drift at row ${i + 1}: ${name}/${classification}/${action}`)
  }
}
console.log(`Migration source manifest: PASS (${actual.length}/${actual.length}; Testnet and isolated Mainnet classifications, paths, checklist and review order synchronized)`)
