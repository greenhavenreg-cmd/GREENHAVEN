#!/usr/bin/env node
/**
 * Generates the repository-only migration inventory and manifest from the canonical
 * supabase/migrations directory. It never connects to or changes a database.
 * Use --check in CI to detect documentation drift without writing files.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const migrationDir = join(root, 'supabase', 'migrations')
const mainnetMigrationDir = join(root, 'supabase', 'migrations-mainnet')
const migrationPath = (file) => {
  const testnetPath = join(migrationDir, file)
  try { statSync(testnetPath); return testnetPath } catch {}
  return join(mainnetMigrationDir, file)
}
const checklistPath = join(root, 'docs', 'MIGRATION_CHECKLIST.md')
const manifestPath = join(root, 'VERIFIED_MANIFEST.txt')
const checkOnly = process.argv.includes('--check')
const listOnly = process.argv.includes('--list')
const diagnosticWrite = process.argv.includes('--write-diagnostic-inventory')

const mainnetOnly = new Set(['20261211220000_run684_mainnet_atomic_pi_marketplace.sql', '20261214194142_run733_mainnet_community_media_directory_contract.sql', '20261214202239_run734_mainnet_daily_claim_v12_enablement.sql'])
const proposals = new Set([
  '20261022010016_community_join_reasons_proposal.sql',
  '20261022010017_community_governance_log_proposal.sql',
])
const requiresApproval = new Set(['20261022010015_connection_request_intents.sql'])
const reviewRequired = new Set([
  '20261207190000_run650_marketplace_offers_returns_storefront.sql',
  '20261207210000_run655_atomic_social_domain_outbox_producers.sql',
  '20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql',
  '20261212180000_run702_testnet_schema_reconciliation.sql',
  '20261213170000_run732_messaging_server_write_acl.sql',
  '20261211030857_gh_auth_control_plane_durable.sql',
  '20261211164113_gh_auth_control_plane_schema_alignment.sql',
  '20261207180000_run649_verified_marketplace_reviews.sql',
  '20261207170000_run648_marketplace_seller_relationships.sql',
  '20261107120001_withdrawal_pin_recovery_questions.sql',
  '20261107130001_wallet_security_hardening.sql',
  '20261106170001_phase8_verified_mission_achievements.sql',
  '20261106123001_phase9_membership_lifecycle_and_renewal_guard.sql',
  '20261106143001_phase9_membership_pi_renewal_strict_provider_guard.sql',
  '20261107160001_membership_active_tier_downgrade_guard.sql',
  '20261108110001_phase3_wallet_rewards_membership_concurrency_recovery.sql',
  '20261107180001_marketplace_sku_variants_atomic_inventory.sql',
  '20261107190001_marketplace_fulfilment_tracking_timeline.sql',
  '20261108120001_gh_community_server_filter_search.sql',
  '20261108150001_repair_pin_storage_and_payout_release.sql',
  '20261111120001_pi_earnings_release_stale_incomplete.sql',
  '20261128120001_run516_pi_earnings_end_execution_unstarted.sql',
  '20261128150001_run517_preserve_first_payout_failure_code.sql',
  '20261202190000_run566_social_notification_keyset_pagination.sql',
  '20261203090001_gh_post_feed_view_counts.sql',
  '20261203100001_run573_engagement_roster_pagination.sql',
  '20261203110001_run574_unique_post_viewers.sql',
  '20261203190000_run594_atomic_matching_block_boundary.sql',
  '20261203200000_run596_phase7_search_keyset.sql',
  '20261203210000_run597_search_mute_privacy.sql',
  '20261203220000_run598_phase7_matching_transactional_outbox.sql',
  '20261205100000_phaseA_premium_service_entitlements.sql',
  '20261205120000_phaseB_creator_research_premium_entitlements.sql',
  '20261204120000_run616_community_chat_membership_automation.sql',
  '20261207110000_run641_messaging_scheduler_expiry.sql',
  '20261207120000_run642_social_privacy_list_rpcs.sql',
  '20261207130000_run644_community_governance_lifecycle.sql',
  '20261207140000_run645_referral_attribution_concurrency.sql',
  '20261129100001_run518_service_role_select_grants.sql',
  '20261129120001_run520_payout_failure_auto_refund.sql',
  '20261129130001_platform_checkout_pi_internal_spend.sql',
  '20261129140001_platform_checkout_internal_refunds.sql',
  '20261109100001_gh_messaging_phase1_controls_search.sql',
  '20261111064320_gh_direct_call_tables_foundation.sql',
  '20261122133100_gh_call_sessions_conversation_fk_index.sql',
  '20261111064321_call_pair_lock_order_and_retry_safety.sql',
  '20261111064446_call_expiry_sweeper_before_start.sql',
  '20261111064542_call_expiry_sweeper_pair_lock_order.sql',
  '20261111131500_run285_durable_message_reactions.sql',
  '20261110100001_withdrawal_rpc_acl_and_recovery_atomicity.sql',
  '20261110110001_wallet_recovery_reset_lock_race_guard.sql',
  '20261110160001_security_definer_rpc_server_only_acl_hardening.sql',
  '20261110170001_function_search_path_hardening.sql',
  '20261110180001_remove_verified_duplicate_indexes.sql',
  '20261110190001_rls_policy_dedup_and_initplan_optimization.sql',
  '20261110200001_supporting_foreign_key_indexes.sql',
  '20261110174922_revoke_client_table_write_and_sequence_privileges.sql',
  '20261110125500_pi_wallet_address_binding_and_verified_a2u_diagnostics.sql',
  '20261112100001_financial_stale_hold_reaper.sql',
  '20261114100001_gh_feed_preferences_durable.sql',
  '20261116045934_pi_wallet_scope_consent_provider_address_discovery.sql',
  '20261116171144_gh_research_studio_public_forms.sql',
  '20261116182000_gh_research_intelligence_platform_foundation.sql',
  '20261116190000_gh_media_evidence_engine.sql',
  '20261117010001_gh_evidence_scoped_upload_chain_of_custody.sql',
  '20261123145603_gh_identity_session_service_role_grants.sql',
  '20261124095500_run383_identity_privacy_service_role_grants.sql',
  '20261124110000_run384_research_foreign_key_indexes.sql',
  '20261124120000_run384_server_rest_table_grants.sql',
  '20261124143000_run390_marketplace_membership_feed_read_grants.sql',
  '20261124150000_run388_research_atomic_schedule_quota.sql',
  '20261125120000_run396_pi_payout_history_rpc.sql',
  '20261125150000_run405_registration_backfill_account_discovery.sql',
  '20261125090000_run407_service_role_earnings_ledger_privileges.sql',
  '20261110210001_pi_a2u_ecosystem_qualification.sql',
  '20261110182120_community_chat_membership_revocation_and_reconciliation.sql',
  '20261110183004_community_server_filter_search_reconciliation.sql',
  '20261110185525_story_idempotent_create_and_owned_media_guard.sql',
  '20261110185528_story_read_path_and_viewer_roster_indexes.sql',
  '20261110190531_post_create_idempotent_owner_and_payload_guard.sql',
  '20261110193134_social_feed_profile_rpc_search_path_hardening.sql',
  '20261027010002_gh_media_asset_create_immutable_identity.sql',
  '20261027010003_gh_media_upload_finalize_identity.sql',
  '20261027010004_ghc_transfer_request_idempotency_intent.sql',
  '20261027010005_ghc_transfer_request_rpc_acl_hardening.sql',
  '20261030010006_pi_earnings_receipt_and_lease_fencing.sql',
  '20261030010007_pi_a2u_shared_sequence_lane.sql',
  '20261030010008_phase7_treasury_reporting_and_case_history.sql',
  '20261030010009_phase20_marketplace_net_proceeds.sql',
  '20261030010010_phase21_marketplace_case_event_journal.sql',
  '20261030010011_phase22_marketplace_adjustments_and_payout_fencing.sql',
  '20261030010012_phase23_treasury_community_reconciliation.sql',
  '20261030010013_phase24_financial_exception_detail.sql',
  '20261030010014_phase25_operational_financial_workflows.sql',
  '20261022010072_gh_curation_pipeline_atomic.sql',
  '20261022010073_reputation_event_integrity.sql',
  '20261022010074_curation_self_vote_guard.sql',
  '20261022010075_allow_self_curation.sql',
  '20261106080001_gh_reputation_intelligence_refresh_recovery.sql',
  '20261106090001_gh_community_post_feed_canonical.sql',
  '20261106110001_phase1_curation_community_guard_reconciliation.sql',
  '20261106130001_gh_story_view_privacy_and_read_performance.sql',
  '20261106150001_marketplace_listing_report_intake.sql',
  '20261022010076_daily_claim_48h_lock.sql',
  '20261022010077_ghc_daily_claim_only_issuance.sql',
  '20261022010078_atomic_membership_purchase.sql',
  '20261022010079_atomic_marketplace_inventory_reservation.sql',
  '20261022010088_ghpv_soft_delete_quality_cleanup.sql',
  '20261022010090_ghpv_soft_delete_atomic.sql',
  '20261022010096_gh_social_notifications_types_extend.sql',
  '20261022010101_gh_content_rewards.sql',
  '20261022010102_gh_profile_content_library.sql',
  '20261022010103_gh_post_reaction_roster_visibility_guard.sql',
  '20261022010104_gh_story_creator_upgrade.sql',
  '20261022010105_gh_messaging_presence_delivery_receipts.sql',
  '20261022010106_gh_story_reactions.sql',
  '20261022010107_gh_post_created_notifications.sql',
  '20261022010101_gh_content_rewards.sql',
  '20261022010102_gh_profile_content_library.sql',
  '20261022010108_gh_system_announcements.sql',
  '20261022010109_gh_post_restore_owner_window.sql',
  '20261022010110_gh_lifecycle_payout_quality_foundation.sql',
  '20261022010087_gh_private_media_references_and_viewer_authz.sql',
  '20261022010111_gh_verified_tip_settlement_payout_reconciliation.sql',
  '20261022010112_ghc_tip_and_creator_reward_atomic_settlement.sql',
  '20261022010113_pi_a2u_sdk_execution_orchestration.sql',
  '20261022010114_ghc_atomic_seller_payout_settlement.sql',
  '20261022010115_paystack_ngn_beneficiaries_and_payouts.sql',
  '20261022010094_pi_payment_intent_idempotency_lookup.sql',
  '20261022010095_pi_payment_intent_atomic_transitions.sql',
  '20261022010097_gh_social_canonical_visibility.sql',
  '20261022010098_gh_social_engagement_write_integrity.sql',
  '20261025010001_gh_community_create_idempotency_guard.sql',
  '20261025090001_backfill_daily_claim_48h_metadata.sql',
  '20261028010001_ghc_canonical_identity_state_and_race_hardening.sql',
  '20261028160000_marketplace_buyer_confirmation_delivery_gate.sql',
  '20261029010001_pi_cashback_attribution_and_period_ledger.sql',
  '20261029010002_pi_cashback_user_statement_rpc.sql',
  '20261029010003_pi_cashback_period_reconciliation_grace.sql',
  '20261029010004_pi_cashback_testnet_a2u_payouts.sql',
  '20261030010001_registration_bonus_v2_reconciliation.sql',
  '20261030010002_pi_earnings_payout_requests.sql',
  '20261030010003_pi_earnings_payout_settlement_recovery.sql',
  '20261031010002_gh_community_chat_review_membership_order.sql',
  '20261101010001_gh_security_control_plane_retention.sql',
  '20261104170001_marketplace_order_read_cleanup_separation.sql',
  '20261104180001_gh_community_list_memberships_viewer.sql',
  '20261105160001_pi_wallet_authorization_explicit_consent_only.sql',
  '20261105170001_phase3_earnings_ledger_integrity_hardening.sql',
  '20261126090001_run429_durable_community_invitations.sql',
  '20261201170300_run543_community_outgoing_join_requests.sql',
  '20261201170400_run544_durable_community_polls.sql',
  '20261216033517_testnet_messaging_conversation_service_role_write_grants.sql',
])

const notes = {
  '20261023040002_gh_security_control_plane_v2.sql': 'Mainnet canonical security-control-plane contract is satisfied by the Mainnet-only reconciliation migrations 20261211030857 and 20261211164113. Do not apply this historical source migration on Mainnet or run bulk db push. Retain this source for fresh targets; Testnet and other targets require independent migration-history and schema validation.',
  '20261212170000_run701_pi_subscription_service_631.sql': 'RUN701 was applied to Testnet under generated remote version 20261212172733. The live wallet_address column and supporting index were verified. This source alias is Testnet-only; do not replay or promote to Mainnet.',
  '20261212180000_run702_testnet_schema_reconciliation.sql': 'RUN702 was applied to Testnet under generated remote version 20261212172826. It is a non-destructive schema checkpoint; retain the exact remote/source alias and verify the checkpoint before any later deployment.',
  '20261212190000_run701_platform_and_community_membership_statistics.sql': 'RUN701 membership statistics is recorded in live Testnet history under generated remote version 20261212203721 and name 20261212190000_run701_platform_and_community_membership_statistics. Map only this exact remote version/name pair; do not replay it. The alias is identity reconciliation, not proof of SQL checksum/effect equivalence.',
  '20261211164113_gh_auth_control_plane_schema_alignment.sql': 'Mainnet auth-control-plane schema alignment and bounded retention. Applied to Mainnet Supabase project zvxymzwahfafeuyxvpzz under remote version 20261211164113 after verifying both prior tables were empty. Recreates the canonical window_ms/hit_count rate-limit schema and bigint event IDs, pins SECURITY DEFINER search_path, adds bounded expiry cleanup, and preserves service_role-only access. Rate-limit allow/deny, event append, and sampled expired-event cleanup smoke tests passed. Not applied to Testnet; do not replay on Mainnet.',
  '20261211030857_gh_auth_control_plane_durable.sql': 'Initial Mainnet auth-control-plane migration applied under remote version 20261211030857. Its initial table shape was subsequently reconciled to the canonical repository contract by 20261211164113_gh_auth_control_plane_schema_alignment.sql. Keep this as a historical Mainnet migration record; do not replay or infer Testnet application.',
  '20261211164113_gh_auth_control_plane_schema_alignment.sql': 'Mainnet-only auth control-plane schema alignment and bounded retention. Applied to Mainnet project zvxymzwahfafeuyxvpzz under remote version 20261211164113 after verifying both prior tables were empty. Canonical window_ms/hit_count rate-limit schema and bigint event IDs; pinned SECURITY DEFINER search_path; sampled bounded expiry cleanup; service_role-only access. Rate-limit allow/deny, event append and sampled cleanup smoke tests passed. Do not replay on Mainnet or infer Testnet application.',
  '20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql': 'RUN656 Discovery/Connect/Match integrity. REVIEW_REQUIRED and unapplied: depends on the canonical connection schema plus RUN598/RUN655 transactional outbox and notification tables. Validate pair advisory-lock ordering, request/accept/block races, trigger enqueue rollback, guarded notification insertion under the same pair lock, outbox status RPC ACLs, notification dedupe, blocked-event cancellation, RLS, service_role-only RPC grants, and all transaction/concurrency acceptance scripts on disposable PostgreSQL 17. The connected Testnet currently lacks gh_domain_outbox/gh_outbox_enqueue; do not apply or db push before reconciling the target migration history and rehearsing the complete prerequisite chain. No Supabase mutation was performed. ',
  '20261205120000_phaseB_creator_research_premium_entitlements.sql': 'Phase B additive Creator Pro, Research Pro and OpenMind AI Premium entitlements. REVIEW_REQUIRED: verify the subscription backfill only touches verified active/trialing service-573 subscriptions; rehearse against the exact PostgreSQL 17 target schema; confirm membership rows remain untouched; test entitlement expiry and service-role-only reads before explicit operator approval.',
  '20261205100000_phaseA_premium_service_entitlements.sql': 'Phase A Premium ledger and private Curation Studio collection tables. REVIEW_REQUIRED: rehearse against a disposable PostgreSQL database; verify service_role-only grants, RLS deny-client posture, provider idempotency, FK to gh_posts, owner-isolated collection APIs, verified_at trust path, and membership non-interference. Do not apply to Testnet or Mainnet until exact schema/history reconciliation and explicit operator approval.',
  '20261204120000_run616_community_chat_membership_automation.sql': 'RUN616 Community Chat membership automation. REVIEW_REQUIRED and unapplied: validate trigger behavior for new/updated memberships, owner auto-enrollment, Members-policy synchronization, Approval-policy explicit consent, leave/removal revocation, rejoin restoration, duplicate membership retries, transaction rollback, RLS, and service_role-only function ACLs on disposable PostgreSQL. Reconcile Testnet migration history and run two-account Community Chat acceptance before explicit Testnet application. Does not change wallet, GHC, Pi, or reward ledgers.',
  '20261201170400_run544_durable_community_polls.sql': 'RUN544: adds atomic Community-scoped poll creation, active-member-only poll listing, one-vote-per-member validation, option membership validation and close-time enforcement. REVIEW_REQUIRED and unapplied: validate SQL against the exact target schema on disposable PostgreSQL 17, test transaction rollback, poll option JSON parsing, concurrent duplicate voting, membership-leave races, closed-poll rejection, RLS and service_role-only ACLs, then reconcile target migration history before Testnet application. No Supabase database has been changed.',
  '20261129130001_platform_checkout_pi_internal_spend.sql': 'RUN528 candidate: introduces a service-role-only, append-only PI earnings debit for platform checkout. HOLD_VALIDATION until SQL is rehearsed against the exact Testnet schema, the earnings lock order is verified against payout reserve/release/settle operations, RLS/ACL/advisors are checked, and double-spend/idempotency/concurrency/recovery tests pass. Does not activate Pi Network payments or Mainnet.',
  '20261124110000_run384_research_foreign_key_indexes.sql': 'RUN442: applied to Testnet jhlsjnmfpakvibuuoygx under generated history version 20261126153605. All 17 expected FK/index contracts were verified valid; all eight affected tables were empty before application. Original source timestamp remains unrecorded; do not replay or run db push until migration-history reconciliation. REVIEW_REQUIRED for other targets.',
  '20261124120000_run384_server_rest_table_grants.sql': 'RUN442: applied to Testnet jhlsjnmfpakvibuuoygx under generated history version 20261126153609. All 13 exact service_role grant contracts were verified; RLS remains enabled, anon/authenticated remain denied, and service_role DELETE is not granted. Original source timestamp remains unrecorded; do not replay or run db push until migration-history reconciliation. REVIEW_REQUIRED for other targets.',
  '20261124150000_run388_research_atomic_schedule_quota.sql': 'RUN443: applied to Testnet jhlsjnmfpakvibuuoygx under generated history version 20261126161545. SECURITY DEFINER RPC compiled and passed invalid-input/missing-project smoke checks; true quota concurrency and duplicate-submit rehearsal remain outstanding. REVIEW_REQUIRED for other targets; do not replay or db push until history reconciliation.',
  '20261125120000_run396_pi_payout_history_rpc.sql': 'RUN443: applied to Testnet jhlsjnmfpakvibuuoygx under generated history version 20261126161553. Owner-scoped read-only projection compiled; service_role-only ACL and bounded empty-scope smoke check verified. Real two-account row-isolation test remains outstanding. REVIEW_REQUIRED for other targets; do not replay or db push until history reconciliation.',
  '20261125150000_run405_registration_backfill_account_discovery.sql': 'RUN443: applied to Testnet jhlsjnmfpakvibuuoygx under generated history version 20261126161603. Replaced the bounded operator-only account-discovery function; all eight account-root columns are text and wrong-confirmation guard was verified. Backfill was NOT invoked; no credits were issued. Require explicit account eligibility/provenance review before invocation. REVIEW_REQUIRED for other targets.',
  '20261126090001_run429_durable_community_invitations.sql': 'RUN443: applied to Testnet jhlsjnmfpakvibuuoygx under generated history version 20261126161651 with RUN441 Community-before-Invitation lock-order correction incorporated. RLS deny-client, indexes, service_role-only RPC ACLs and non-mutating smoke guards verified. True two-connection create/accept/decline rehearsal remains outstanding. REVIEW_REQUIRED for other targets; do not replay or db push until history reconciliation.',
  '20261124143000_run390_marketplace_membership_feed_read_grants.sql': 'RUN442: applied to Testnet jhlsjnmfpakvibuuoygx under generated history version 20261126153614. Internal assertions passed; four server-only tables retain RLS and client SELECT denial with service_role SELECT. Original source timestamp remains unrecorded; do not replay or run db push until migration-history reconciliation. REVIEW_REQUIRED for other targets.',
  '20261125090000_run407_service_role_earnings_ledger_privileges.sql': 'RUN407: applied to the intended Testnet project jhlsjnmfpakvibuuoygx and postflight-verified. Grants SELECT, INSERT, UPDATE only to service_role for the earnings ledger; RLS remains enabled, anon/authenticated SELECT remain denied, and DELETE is not granted. This is not proof of end-to-end reward or payout settlement. Reconcile migration history before applying to any other target.',
  '20261125160000_run406_server_read_privilege_reconciliation.sql': 'RUN406: applied to the intended Testnet project jhlsjnmfpakvibuuoygx via the migration tool and postflight-verified. Grants SELECT only to service_role for canonical social visibility, marketplace catalog/variants and membership entitlement reads; keeps RLS enabled and PUBLIC/anon/authenticated denied. No rows, balances, or provider state changed. The tool recorded the same idempotent migration name twice in adjacent history versions; do not rewrite migration history. For any other target, reconcile history and review independently before applying.',
  '20261125130000_run397_testnet_registration_bonus_100_pi.sql': 'RUN397: applied to the intended Testnet project jhlsjnmfpakvibuuoygx and recorded as 20261125065113. The cumulative 100 PI campaign counts prior valid registration credits, uses a distinct idempotency key/account lock, and keeps status/claim/backfill RPCs service-role-only. One verified account received the already documented idempotent 100 PI available ledger credit; this is a ledger entry, not an on-chain Pi transfer. Hold other targets until their migration histories and network fences are reconciled.',
  '20261207140000_run645_referral_attribution_concurrency.sql': 'RUN645 serializes referral attribution per referred account, makes exact-code retries idempotent and rejects attempts to replace an existing inviter. No balances or reward rates change. REVIEW_REQUIRED: validate advisory-lock concurrency, exact retry, alternate-code rejection, disabled-code behavior and service-role ACLs on disposable PostgreSQL; reconcile target migration history before application. Not applied to Supabase.',
  '20261125140000_run397_referral_quality_caps_and_summary.sql': 'RUN397 adds a server-side referral aggregate to avoid silently truncated counts, serializes reward-cap checks per referrer, preserves one reward per referred account and membership reference, and caps referral rewards at 5% (maximum 25 GHC) and 50 qualifying referrals per rolling 30 days. REVIEW_REQUIRED: validate SQL and existing membership charge call sites on disposable PostgreSQL, confirm caller only invokes after verified settled membership charge, test concurrency/idempotency/self-referral and client ACLs, reconcile target migration history, and keep settlement disabled until approved. Not applied to Supabase.',
  '20261124143000_run390_marketplace_membership_feed_read_grants.sql': 'RUN442: applied to Testnet jhlsjnmfpakvibuuoygx under generated history version 20261126153614. Internal assertions passed; four server-only tables retain RLS and client SELECT denial with service_role SELECT. Original source timestamp remains unrecorded; do not replay or run db push until migration-history reconciliation. REVIEW_REQUIRED for other targets.',
  '20261124120000_run384_server_rest_table_grants.sql': 'RUN442: applied to Testnet jhlsjnmfpakvibuuoygx under generated history version 20261126153609. All 13 exact service_role grant contracts were verified; RLS remains enabled, anon/authenticated remain denied, and service_role DELETE is not granted. Original source timestamp remains unrecorded; do not replay or run db push until migration-history reconciliation. REVIEW_REQUIRED for other targets.',
  '20261122133100_gh_call_sessions_conversation_fk_index.sql': 'RUN384 recovered the missing source file for the already-applied Testnet migration version 20261122133100. The live catalog confirms the conversation-leading index on public.gh_call_sessions(conversation_id, created_at DESC). The original SQL was not retrievable; this is a catalog-derived, idempotent reconstruction, not byte-identical original SQL. REVIEW_REQUIRED for any new target; the connected Testnet already records this version and must not replay it.',
  '20261111064320_gh_direct_call_tables_foundation.sql': 'RUN384 recovered the missing source file from the connected Testnet PostgreSQL catalog after migration history showed version 20261111064320 applied but no matching repository file. Table columns, constraints, indexes, deny-client RLS policies, trigger function and service_role grants were reconstructed from the live catalog. This is not byte-identical original SQL. REVIEW_REQUIRED: validate the reconstructed DDL on a disposable clean database before using it for a new environment; the connected Testnet already records this version and must not replay it.',
  '20261129130001_platform_checkout_pi_internal_spend.sql': 'RUN528 candidate: introduces a service-role-only, append-only PI earnings debit for platform checkout. HOLD_VALIDATION until SQL is rehearsed against the exact Testnet schema, the earnings lock order is verified against payout reserve/release/settle operations, RLS/ACL/advisors are checked, and double-spend/idempotency/concurrency/recovery tests pass. Does not activate Pi Network payments or Mainnet.',
  '20261124110000_run384_research_foreign_key_indexes.sql': 'RUN442: applied to Testnet jhlsjnmfpakvibuuoygx under generated history version 20261126153605. All 17 expected FK/index contracts were verified valid; all eight affected tables were empty before application. Original source timestamp remains unrecorded; do not replay or run db push until migration-history reconciliation. REVIEW_REQUIRED for other targets.',
  '20261124095500_run383_identity_privacy_service_role_grants.sql': 'Explicit least-privilege service_role table grants for durable profiles, achievements, progress reads and feed mute-list reads. Created after Preview runtime logs showed gh_user_profiles upsert HTTP 403. REVIEW_REQUIRED: reconcile exact Testnet migration history, verify role/table privileges and RLS on a disposable PostgreSQL database, then apply only to Testnet after operator review. No data or financial rows are changed.',
  '20261116170409_gh_field_reports_public_intake.sql': 'Applied to GH Connect Testnet on 2026-11-16 after reviewing the source proposal. Creates service-role-only durable field report storage with RLS enabled and no anon/authenticated table access; append RPC execution is service_role-only. Postflight verified RLS enabled, anon/authenticated SELECT denied, service_role SELECT allowed, and RPC execute denied to anon/authenticated but allowed to service_role. Do not replay on Testnet; reconcile this exact version/name in future migration workflows.',
  '20261116171144_gh_research_studio_public_forms.sql': 'Applied to GH Connect Testnet on 2026-11-16. Creates owner-managed research projects and anonymous public response storage. RLS enabled; anon/authenticated table privileges explicitly revoked; service_role only. Owner authorization and public publication checks are enforced in server routes. Do not replay on Testnet; remains REVIEW_REQUIRED for Preview end-to-end acceptance, migration-history reconciliation, and any other target.',
  '20261116182000_gh_research_intelligence_platform_foundation.sql': 'New additive Research Intelligence foundation for evidence metadata, project roles, configurable geography, election contests/candidates/agent assignments/tallies, exam attempts, durable challenge participation/events, poll policy settings and audit history. RLS enabled and direct anon/authenticated privileges revoked. REVIEW_REQUIRED: validate all FK/unique/index behavior and storage integration on a disposable PostgreSQL database; import Nigeria geographic data only with recorded source/version/licence and verified parent-child integrity; do not treat this migration as applied to Testnet or Mainnet.',
  '20261116190000_gh_media_evidence_engine.sql': 'Additive integration of the existing private gh-media upload pipeline with Research response evidence and Field Desk report evidence. Adds media asset references, private evidence review metadata, and service_role-only field report evidence records. REVIEW_REQUIRED: validate foreign keys against the exact Testnet schema, exercise signed upload/finalization and authorized evidence delivery, verify owner/admin isolation, and do not apply before target migration history reconciliation.',
  '20261117010001_gh_evidence_scoped_upload_chain_of_custody.sql': 'Adds project/submission-key and field-session/report scoped upload sessions, streamed SHA-256 evidence provenance fields, fail-closed scan/quarantine state, validated geographic unit references, field-session JTI binding on reports, and append-only SHA-256 evidence chain triggers. Depends on 20261116182000 research intelligence foundation and 20261116190000 media evidence integration. REVIEW_REQUIRED: validate SQL and trigger behavior on disposable PostgreSQL, apply dependencies in order only after Testnet history reconciliation, connect a trusted malware scanner and verify its HMAC callback, test signed upload/hash/authorization paths, and do not apply to Mainnet.',
  '20261107160001_membership_active_tier_downgrade_guard.sql': 'Run #295 source hardening: row-level guard blocks active/unexpired VVIP to VIP downgrade. Still requires disposable PostgreSQL trigger rehearsal and confirmation that expiry/revocation/upgrade paths remain valid before Testnet application.',
  '20261107180001_marketplace_sku_variants_atomic_inventory.sql': 'Run #295 source hardening: service-role-only variant RPCs use pinned search_path; reservation release/commit now fails closed on inventory underflow instead of clamping counters. Requires clean-schema and concurrent reservation/payment/cancellation/expiry tests before application.',
  '20261107190001_marketplace_fulfilment_tracking_timeline.sql': 'Run #295 source hardening: reuses the canonical Phase 21 immutable order-event journal, preserves existing event vocabulary, and pins SECURITY DEFINER search_path. Requires PostgreSQL rehearsal and buyer/seller state-transition tests; no escrow or settlement mutation is permitted.',
  '20261108110001_phase3_wallet_rewards_membership_concurrency_recovery.sql': 'Run #295 source hardening: adds per-account advisory serialization to membership purchase and reward claim while preserving the newer Run 291 payout cancellation function verbatim, including provider receipt/verification evidence guards. Must be rehearsed against exact live function/table contracts before application.',
  '20261109100001_gh_messaging_phase1_controls_search.sql': 'Run #295 source hardening: pins every SECURITY DEFINER search_path and keeps service_role-only RPCs, active-membership checks, read-receipt preferences and bounded indexed search. Requires disposable PostgreSQL and messaging privacy/receipt tests before application.',
  '20261110210001_pi_a2u_ecosystem_qualification.sql': 'Run #295 source hardening: operator-attested KYC evidence and distinct verified Testnet A2U recipients remain service_role-only; provider metadata is bounded to 16 KiB and no payment execution is added. Requires operator workflow review and PostgreSQL rehearsal before application.',
  '20261111064321_call_pair_lock_order_and_retry_safety.sql': 'Recovered verbatim from the active GH Connect Testnet supabase_migrations.schema_migrations statement history on 2026-11-11. Applied Testnet only. Restores source for pair-serialized call start/transition/signaling, participant/block revalidation, signal ordering/volume bounds, idempotent call IDs, and service_role-only RPC ACLs. Do not replay; clean-database validation and full missing-history reconciliation remain required.',
  '20261111064446_call_expiry_sweeper_before_start.sql': 'Recovered verbatim from the active GH Connect Testnet supabase_migrations.schema_migrations statement history on 2026-11-11. Applied Testnet only. Restores source for expiry of abandoned ringing/accepted calls and signal cleanup before starting a new call. Superseded by the pair-lock-safe 20261111064542 migration. Do not replay; clean-database validation and full missing-history reconciliation remain required.',
  '20261111064542_call_expiry_sweeper_pair_lock_order.sql': 'Recovered verbatim from the active GH Connect Testnet supabase_migrations.schema_migrations statement history on 2026-11-11. Applied Testnet only. Restores source for lock-order-safe stale-call expiry and signal cleanup before call creation. Do not replay; clean-database validation and full missing-history reconciliation remain required.',
  '20261110174922_revoke_client_table_write_and_sequence_privileges.sql': 'Run #269: applied to GH Connect Testnet under generated history version 20261110174922. Revokes anon/authenticated INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES and TRIGGER on all existing public tables; revokes USAGE/SELECT/UPDATE on public sequences; and removes postgres-owned default grants for future public tables/sequences. Existing SELECT/RLS and service_role privileges are preserved. Postflight confirms 0/140 public tables with client write privileges and 0/9 sequences accessible to client roles. Mainnet remains inactive and untouched; reconcile CLI history before any other target.',
  '20261110182120_community_chat_membership_revocation_and_reconciliation.sql': 'Run #270: applied to active GH Connect Testnet under generated history version 20261110182120. Community leave and moderator removal now revoke the separate realtime conversation membership in the same transaction; community join/leave/removal serialize on the community row; chat-state requires active community membership; stale community-chat grants and stale requests are reconciled without deleting conversation or message history. Testnet postflight: stale active community-chat memberships fell from 1 to 0. Mainnet untouched; REVIEW_REQUIRED for every other target until history/schema reconciliation.',
  '20261110183004_community_server_filter_search_reconciliation.sql': 'Run #270: applied to active GH Connect Testnet under generated history version 20261110183004. Adds bounded public-only full-text search and deterministic offset pagination for community discovery, plus category/search indexes. Testnet smoke query: all_count=1, no-match query_count=0, filtering=server-side; function search_path is pg_catalog, public and execution is service_role-only. Mainnet untouched; REVIEW_REQUIRED for every other target until migration-history reconciliation.',
  '20261110185525_story_idempotent_create_and_owned_media_guard.sql': 'Run #271: applied to active GH Connect Testnet under generated history version 20261110185525. Story create now uses a stable story ID as an idempotency key, rejects cross-owner ID collisions, validates 500-character content and supported audiences/media types, and verifies durable media belongs to the authenticated story owner and is ready. Story RPC search paths are pinned to pg_catalog, public; execution remains service_role-only. No existing stories or media rows were rewritten. Mainnet untouched; REVIEW_REQUIRED for every other target until source/remote migration history is reconciled.',
  '20261110185528_story_read_path_and_viewer_roster_indexes.sql': 'Run #271: applied to active GH Connect Testnet under generated history version 20261110185528. Adds deterministic active-story feed ordering and newest-first story-viewer roster indexes. Additive index-only change; no story/view/reaction data changed. Mainnet untouched; REVIEW_REQUIRED for every other target until source/remote migration history is reconciled.',
  '20261110190531_post_create_idempotent_owner_and_payload_guard.sql': 'Run #271: applied to active GH Connect Testnet under generated history version 20261110190531. Replaces gh_post_create with stable-ID idempotency, exact payload comparison, owner collision rejection, retired-ID rejection, bounded content/media and fixed search_path; execution remains service_role-only. Synthetic create/retry/changed-payload/cross-owner/retired-ID tests passed and the synthetic row was deleted. No existing post rows were rewritten. Mainnet untouched; REVIEW_REQUIRED for every other target until source/remote migration history is reconciled.',
  '20261108120001_gh_community_server_filter_search.sql': 'Original Phase 10.2 community search migration. Equivalent function/index definitions were applied to active Testnet under Run #270 generated history version 20261110183004. Keep this historical source migration REVIEW_REQUIRED until the original source/remote history is reconciled; do not bulk replay it. The new Run #270 reconciliation migration is the Testnet-recorded source mirror.',
  '20261110110002_marketplace_orders_list_rpc_alias_fix.sql': 'Run #258: Testnet-only read-path repair for the confirmed 42703 alias defect in gh_marketplace_orders_list_for_user. Replaces the projection with the existing order getter, orders by the real created_at column, caps output at 200, pins search_path, and preserves service_role-only execution. No order, stock, payment, or ledger rows are changed.',
  '20261110190001_rls_policy_dedup_and_initplan_optimization.sql': 'Run #254 applied idempotently on Testnet under generated history versions 20261110093142 and 20261110093227 (the policy cleanup was submitted twice; both records are retained). Removed eight provably redundant false/identical permissive policies while retaining the specific SELECT policies and RLS deny-write behavior; wrapped auth.uid() in SELECT for all seven flagged policies. Postflight: 0 multiple-permissive-policy and 0 auth_rls_initplan findings.',
  '20261110200001_supporting_foreign_key_indexes.sql': 'Run #255 applied on Testnet under generated history version 20261110093228. Added all eleven advisor-confirmed FK-supporting indexes; postflight unindexed_foreign_keys count is zero. The indexes may appear unused on low-traffic Testnet; do not remove them without workload evidence.',
  '20261110200001_supporting_foreign_key_indexes.sql': 'Run #255: add eleven advisor-confirmed missing FK-supporting btree indexes. No rows or constraints are modified; postflight must confirm unindexed_foreign_keys count reaches zero. Do not use this as a reason to drop unused indexes.',
  '20261110190001_rls_policy_dedup_and_initplan_optimization.sql': 'Run #254 safe RLS/performance cleanup. Removes only duplicate permissive policies whose predicates are false or identical; no write policy is introduced, and RLS remains enabled. Wraps auth.uid() in scalar SELECTs for the seven advisor-flagged policies. Validate postflight: 0 multiple-permissive-policy and 0 auth_rls_initplan findings, with public SELECT and client write-deny semantics unchanged.',
  '20261110180001_remove_verified_duplicate_indexes.sql': 'Run #253 applied idempotently on Testnet under generated history versions 20261110092347 and 20261110092407 (the cleanup command was submitted twice; both records are retained and must not be manually deleted). Drops uq_ghc_earned_user_ref because it is identical to uq_ghc_earned_posted_ref; drops idx_gh_community_reports_status_created because it is identical to idx_gh_community_reports_queue. Catalog confirmed neither dropped index backs a constraint. Earlier source migrations were corrected to avoid recreating duplicates.',
  '20261110170001_function_search_path_hardening.sql': 'Run #252 applied on Testnet under generated history version 20261110092226. Both functions were inspected: ghc_available_balance fully qualifies public.ghc_transactions; gh_reputation_level_from_points uses only built-ins. Both now have search_path=pg_catalog; the two mutable-search-path security warnings are cleared. CLI history reconciliation remains required.',
  '20261110160001_security_definer_rpc_server_only_acl_hardening.sql': 'Run #251 security hardening applied and verified on Testnet under generated history version 20261110092119. Preflight found 112 of 290 public SECURITY DEFINER functions executable by anon/authenticated, including wallet, transfer, withdrawal, marketplace and community mutations. Postflight confirms 0/290 client-executable, 286/290 remain service_role-executable, and the four internal/legacy/disabled functions retain their previous non-service_role state. The postgres-owned public-schema default now grants EXECUTE only to postgres/service_role. Supabase CLI was unavailable; source file uses the repository timestamp naming convention and must be reconciled with generated live history before any db push.',
  '20261106110001_phase1_curation_community_guard_reconciliation.sql': 'Equivalent source SQL applied and postflight-verified on GH Connect Testnet on 2026-11-10 under MCP migration record phase1_curation_community_guard_reconciliation (generated version 20261110091735). This applies canonical visibility/self-curation checks, per-user quota serialization and community feed cursor parity. The internal GHPV writer and curation count RPC are server-only after Run #251; no curation votes or activity rows were created. Canonical filename/version is not recorded under its original version; reconcile CLI history before future db push. GHC curation credits remain intentionally disabled by the Daily-Claim-only issuance policy.',
  '20261022010019_gh_pi_identities.sql': 'Live Testnet review (2026-11-10) confirmed the unique index uq_gh_pi_identities_gh_user_id exists. Run #250 hardens the application store to fail closed on database lookup errors and to use insert-only identity creation; see docs/TESTNET-RECONCILIATION-2026-11-10.md.',
  '20261107170001_phase7_durable_community_governance.sql': 'Equivalent source SQL applied and postflight-verified on GH Connect Testnet on 2026-11-10 under MCP migration record phase7_durable_community_governance_reconciliation (generated version 20261110085225). The existing idx_gh_community_reports_queue covers the report queue access path; only the missing moderation-actor index was added. Canonical filename/version is not recorded under its original version; reconcile CLI history before future db push.',
  '20261108110001_phase3_wallet_rewards_membership_concurrency_recovery.sql': 'Phase 3 closeout across PI payout reservation recovery, GHC reward claim replay and GHC membership purchase serialization. Validate that only reserved Pi Testnet requests with no provider payment/txid, no execution start/lease and zero attempts are released; processing/uncertain requests retain funds until authoritative provider reconciliation; exact gross reservation is compensated once; response reasons are owner-scoped; claim replay by pending UUID/rewardId returns one posted credit; and concurrent membership preflight/debit is serialized with active-tier and downgrade guards. Run concurrency and rollback tests on disposable PostgreSQL plus authenticated Pi Testnet before applying to either live environment. REVIEW_REQUIRED and unapplied.' ,
  '20261107180001_marketplace_sku_variants_atomic_inventory.sql': 'Phase 9.3 durable SKU variants and atomic per-variant inventory. Testnet preflight confirms the required legacy listing/order/expiry RPCs and stock trigger exist, the variant table/columns are absent, and there are zero orders. The legacy reservation RPC rename is conditional/idempotent and fails closed if both/neither function names exist. Still validate migration order/history, seller SKU uniqueness, variant replacement atomicity, lock ordering, concurrent oversell attempts, expiry/cancellation release, payment-verification stock commit, legacy-RPC bypass rejection, idempotency conflicts, RLS and service_role ACLs on disposable PostgreSQL. Exercise both GHC and Pi Testnet payment lifecycle with synthetic users before any enablement. This migration remains REVIEW_REQUIRED and unapplied; no live marketplace orders exist, so do not enable finite-stock variant sales until database concurrency and payment-race evidence passes.',
  '20261108120001_gh_community_server_filter_search.sql': 'Phase 10.2 server-side public community search. Validate the exact functional GIN expression/index selection, category filtering, plainto_tsquery semantics, bounded offset/limit, deterministic created_at/id ordering, total/hasMore pagination, public-only privacy scope, service_role-only function ACL, and existing RPC compatibility on disposable PostgreSQL. This migration does not expose private/invite communities or alter membership authority. REVIEW_REQUIRED and unapplied; reconcile Testnet/Mainnet migration histories independently.',
  '20261107190001_marketplace_fulfilment_tracking_timeline.sql': 'Phase 9.4 durable seller fulfilment and buyer tracking. Testnet preflight confirms zero orders and the Phase 21 immutable event journal with actor_source/before_state/after_state and the expected restrictive event_type vocabulary. The source migration reuses the existing journal and extends its original trigger; the 194 SKU migration must run first because this migration snapshots variant fields. It remains REVIEW_REQUIRED and unapplied until disposable PostgreSQL validation proves exact schema compatibility, trigger behavior, legacy-audit import idempotency, and shipping/pickup/digital state transitions.',
  '20261031010002_gh_community_chat_review_membership_order.sql': 'Security-sensitive Community Chat approval ordering fix. Validate owner-only approval, active-membership requirement, idempotent retries, request-state preservation on rejected approval, and conversation membership on disposable PostgreSQL/Testnet before applying.',
  '20261101010001_gh_security_control_plane_retention.sql': 'Security-control-plane retention and bounded cleanup. Validate cleanup query plans, sampled invocation frequency, event expiry behavior, row-lock/concurrency behavior, and service_role-only RPC execution on disposable PostgreSQL before applying; do not infer remote migration status.',
  '20261104170001_marketplace_order_read_cleanup_separation.sql': 'Phase 23 lock-scope hardening. Validate the side-effect-free order snapshot, explicit application cleanup RPC, service_role ACL, expired reservation behavior, and concurrent order transition/cleanup behavior on disposable PostgreSQL and Testnet. Review migration ordering/history before applying.',
  '20261104180001_gh_community_list_memberships_viewer.sql': 'New viewer-scoped community membership read view. Validate grants, RLS/view security semantics, owner/member/non-member visibility, and query plans on disposable PostgreSQL; reconcile target migration history before any application.',
  '20261105160001_pi_wallet_authorization_explicit_consent_only.sql': 'Security-sensitive Pi payout-consent grant replacement. Validate exact identity mapping, user-explicit-only source enforcement, advisory-lock concurrency, superseding of stale active authorizations, audit-event insertion, service_role-only ACLs, and rollback behavior on disposable PostgreSQL/Testnet before applying. Reconcile target migration history first; this migration does not authorize users or enable payouts.',
  '20261105170001_phase3_earnings_ledger_integrity_hardening.sql': 'Financially sensitive append-only PI earnings ledger hardening. Validate trigger behavior, per-user advisory-lock serialization, exact payload-bound idempotency for credit/reserve/settle/release, service_role-only RPC grants, and payout reconciliation on disposable PostgreSQL/Testnet before applying. Additive only; does not execute or enable payouts.',
  '20261106143001_phase9_membership_pi_renewal_strict_provider_guard.sql': 'Phase 9 strict Pi renewal discriminator follow-up. Validate null/missing provider, currency and purpose rejection, service-role-only execution, existing function signature/ACL compatibility and all renewal idempotency cases on disposable PostgreSQL/Testnet; reconcile remote migration history before applying.',
  '20261106123001_phase9_membership_lifecycle_and_renewal_guard.sql': 'Phase 9 membership lifecycle and verified-renewal hardening. Validate canonical PI provider/currency/purpose/product/amount checks, catalog-derived calendar duration (including one bonus month), row/advisory-lock idempotency, 72-hour continuity-only grace (no access during gap), trigger-generated immutable lifecycle events, user-scoped lifecycle RPC, service_role-only ACLs, and expiry sweep behavior on disposable PostgreSQL/Testnet before applying. No auto-renewal, refund, GHC debit, Pi transfer, or Mainnet execution is introduced; reconcile remote migration history first.',
  '20261106090001_gh_community_post_feed_canonical.sql': 'Phase 1 canonical community-post read RPC. Validate active-member authorization, gh_post_viewer_can_read dependency, viewer-specific curation/reaction projection, keyset cursor boundaries, query plan/index use, and service_role-only ACL on disposable PostgreSQL before Testnet application. Read-only; does not mutate posts, votes, rewards, or wallet balances.',
  '20261106130001_gh_story_view_privacy_and_read_performance.sql': 'Phase 2 Stories privacy and read-path hardening. Depends on gh_stories, gh_story_views, gh_story_reactions, gh_follows and ghc_user_blocks. Validate owner/follower/friend/private/matches-only access, bidirectional block denial, idempotent view recording, viewerHasViewed and reaction projections, side-effect-free list RPC, index selection, legacy gh_story_view service-role revocation, and versioned gh_story_view_authorized_v2 service_role-only ACL on disposable PostgreSQL before Testnet application. The app fails closed for view writes until this migration is deployed.',
  '20261106150001_marketplace_listing_report_intake.sql': 'Phase 3 Marketplace durable listing-report intake. Validate listing FK behavior, authenticated actor binding through the server-only RPC, self-report rejection, one-report-per-user/listing idempotency, report reason constraints, RLS deny-all client access, service_role-only table/function privileges, operator-key queue access, row-locked terminal status transitions, and rate-limit failure behavior on disposable PostgreSQL/Testnet before applying. No payment, inventory, order, wallet, GHC, Pi, or payout mutation.',
  '20261022010015_connection_request_intents.sql': 'Product/security review; do not auto-apply.',
  '20261025010001_gh_community_create_idempotency_guard.sql': 'Review community ID-conflict behavior and verify same-owner retries plus cross-owner rejection on disposable PostgreSQL/Testnet before applying; reconcile remote migration history first.',
  '20261027010003_gh_media_upload_finalize_identity.sql': 'Review upload-session finalization against concurrent retries and media asset lifecycle on disposable PostgreSQL; verify asset/session identity matching and service-role ACL before applying.',
  '20261027010004_ghc_transfer_request_idempotency_intent.sql': 'Verify idempotency conflict behavior and unique-key race handling on disposable PostgreSQL before deployment.',
  '20261027010005_ghc_transfer_request_rpc_acl_hardening.sql': 'Verify function ACL and search_path on disposable PostgreSQL; confirm service_role-only execution and no unexpected inherited grants before deployment.',
  '20261025090001_backfill_daily_claim_48h_metadata.sql': 'Review exact pending DAILY_CLAIM_V12 rows and metadata before applying on Testnet. Backfill does not change amounts/status, but unlocks strict claim RPC eligibility after the original 48-hour timestamp; reconcile remote history first.',
  '20261030010002_pi_earnings_payout_requests.sql': 'Financially critical PI earnings payout request/reservation foundation. Validate idempotency payload conflicts, concurrent reservations, fee/gross/net conservation, RLS and service-role ACLs on disposable PostgreSQL; apply only with the matching settlement/recovery migration after review.',
  '20261030010009_phase20_marketplace_net_proceeds.sql': 'Financially critical seller proceeds snapshot and payout-basis replacement. Validate trigger timing against PI/GHC verification, commission rounding and configured fee policy, immutable-row behavior, payout allocations, legacy allocated orders, concurrent requests, RLS and service_role ACLs on disposable PostgreSQL. Verify both payment rails on Pi/GHC Testnet; do not apply until reviewed.',
  '20261030010010_phase21_marketplace_case_event_journal.sql': 'Append-only marketplace lifecycle audit trail. Validate trigger ordering with all order/payment RPCs, actor claim propagation through service-role calls, insert/update event coverage, RLS, immutable trigger behavior, event volume and index performance on disposable PostgreSQL. This records state changes only; it does not implement refunds, chargebacks, dispute decisions or fund settlement. Do not apply until reviewed.',
  '20261030010011_phase22_marketplace_adjustments_and_payout_fencing.sql': 'Financially critical immutable refund/chargeback/dispute adjustment ledger and seller-net payout reservation replacement. Validate dependency order, order and payout lock compatibility, duplicate payload conflicts, partial-refund seller/platform split, allocation conservation, historical gross allocations, RLS and service_role ACLs on disposable PostgreSQL. Provider refunds/chargebacks are not executed by this RPC. Reconcile all order-mutating RPCs and external payout workers before applying; do not apply until reviewed.',
  '20261030010008_phase7_treasury_reporting_and_case_history.sql': 'Financially sensitive treasury reporting and operator case-history layer. Validate every aggregate against independently queried source rows, service-role-only RPC ACLs, append-only event history, case concurrency, RLS, date-window semantics, and read-only behavior on disposable PostgreSQL before Testnet application; no live payout or reservation state is changed.',
  '20261030010003_pi_earnings_payout_settlement_recovery.sql': 'Financially critical PI earnings payout settlement and failure recovery RPCs. Validate exact provider receipt bindings, net-vs-gross conservation, transaction rollback, duplicate receipt handling, authoritative cancellation-only release, and service_role ACLs on disposable PostgreSQL. Server provider verification and Pi Testnet E2E are still required; never auto-apply.',
  '20261028010001_ghc_canonical_identity_state_and_race_hardening.sql': 'Phase 2 identity lifecycle and concurrency hardening. Review existing identity rows, verify status semantics and advisory-lock behavior on disposable PostgreSQL, then validate create/retry/suspend/delete/resolve cases on Testnet before applying.',
  '20261028160000_marketplace_buyer_confirmation_delivery_gate.sql': 'Phase 10 delivery/completion lifecycle gate. Review existing commerce RPC signature and transition policy, then test delivered/service-active, premature confirmation, duplicate confirmation, dispute, and concurrent buyer/seller actions on disposable PostgreSQL and Testnet before applying; reconcile target migration history first.',
  '20261029010001_pi_cashback_attribution_and_period_ledger.sql': 'Financially critical cashback foundation. Validate the additive paying-user attribution, service-role-only RPC ACLs, exact PI atomic-unit math, fixed four-month UTC windows, refund/chargeback attribution, concurrent close retries and entitlement uniqueness on disposable PostgreSQL. This does not integrate payment producers or enable A2U payouts; reconcile target migration history first.',
  '20261029010002_pi_cashback_user_statement_rpc.sql': 'Financially critical user-scoped statement RPC. Validate user isolation, service_role-only execution, no direct table grants, response bounds and compatibility with the period-ledger migration on disposable PostgreSQL; this is read-only and does not enable withdrawals. Reconcile target migration history first.',
  '20261029010003_pi_cashback_period_reconciliation_grace.sql': 'Financially critical period-close wrapper. Validate SECURITY DEFINER ownership, renamed function privileges, seven-day late-revenue reconciliation grace, idempotent close retries and boundary timestamps on disposable PostgreSQL. Reconcile target project migration history before applying; never auto-apply.',
  '20261029010004_pi_cashback_testnet_a2u_payouts.sql': 'Financially critical Testnet-only user cashback A2U payout ledger. Validate service-role-only RPCs, shared global sequence lease, entitlement reservation uniqueness, recipient binding, provider evidence, retry after timeout and no duplicate transfer on disposable PostgreSQL and Pi Testnet. Requires explicit server secrets and funded Testnet app wallet; never enables Mainnet and must not be auto-applied.',
  '20261022010016_community_join_reasons_proposal.sql': 'Proposal only; do not apply without explicit approval.',
  '20261022010017_community_governance_log_proposal.sql': 'Proposal only; do not apply without explicit approval.',
  '20261022010027_gh_messaging_durable.sql': 'Durable messaging; flag remains off until two-user authorization gate passes.',
  '20261022010071_ghc_curation_rewards.sql': 'Curation credit is redistribution; Testnet-first and explicit Mainnet approval required.',
  '20261022010072_gh_curation_pipeline_atomic.sql': 'Review vote/reward/GHPV transaction ordering on disposable PostgreSQL and Testnet.',
  '20261022010073_reputation_event_integrity.sql': 'Review canonical event point values and migration dependencies.',
  '20261022010074_curation_self_vote_guard.sql': 'Historical self-curation denial; the later allowance migration superseded this at that point, and the 2026-11-06 Phase 1 reconciliation migration explicitly restores the final no-self-curation policy consistently across preflight and write paths.',
  '20261022010075_allow_self_curation.sql': 'Historical display-only self-curation allowance; superseded by the 2026-11-06 Phase 1 reconciliation migration, which consistently denies self-curation so it cannot affect independent review or settlement.',
  '20261022010076_daily_claim_48h_lock.sql': 'Validate boundary, idempotency and concurrent redemption on disposable PostgreSQL.',
  '20261022010077_ghc_daily_claim_only_issuance.sql': 'Issuance guard must later allow only the dedicated qualifying-referral path in addition to Daily Claim.',
  '20261022010078_atomic_membership_purchase.sql': 'Review schema/function signatures and atomic entitlement behaviour on disposable PostgreSQL.',
  '20261022010079_atomic_marketplace_inventory_reservation.sql': 'Validate row-lock concurrency, expiry/payment races, cancellation and recovery on disposable PostgreSQL.',
  '20261022010103_gh_post_reaction_roster_visibility_guard.sql': 'Review visibility and block checks; Testnet two-account validation required.',
  '20261022010104_gh_story_creator_upgrade.sql': 'Review audience visibility and matching fail-closed behaviour on Testnet.',
  '20261022010105_gh_messaging_presence_delivery_receipts.sql': 'Testnet-first; follow supabase/MESSAGING_PRESENCE_DEPLOY.md.',
  '20261022010106_gh_story_reactions.sql': 'Testnet-first; verify owner/block-protected toggle and visible counts.',
  '20261022010107_gh_post_created_notifications.sql': 'Review notification-type dependency and verify follower delivery on Testnet.',
  '20261022010101_gh_content_rewards.sql': 'Future-dated at the 2026-10-21 audit baseline; review dependencies, reward economics, authorization and target history before any application.',
  '20261022010102_gh_profile_content_library.sql': 'Future-dated at the 2026-10-21 audit baseline; review privacy/RLS, ownership and dependent API consumers before any application.',
  '20261022010109_gh_post_restore_owner_window.sql': 'Future-dated at the 2026-10-21 audit baseline; review deletion/restore policy, ownership and dependency order before any application.',
  '20261022010110_gh_lifecycle_payout_quality_foundation.sql': 'Future-dated at the 2026-10-21 audit baseline; payout/lifecycle controls require schema dependency review and disposable PostgreSQL validation before any application.',
  '20261022010108_gh_system_announcements.sql': 'Review announcement API ownership, RLS, and read-state behavior on Preview/Testnet before release.',
  '20261022010087_gh_private_media_references_and_viewer_authz.sql': 'Review function dependencies and test owner/public/follower/mutual/story/profile/message/marketplace/community access and blocked-user denial on two-user Testnet. Backfill is additive; do not flip bucket private until all consumers and legacy assets are reconciled.',
  '20261022010111_gh_verified_tip_settlement_payout_reconciliation.sql': 'Financially critical: validate on disposable PostgreSQL and Testnet. Confirm Pi provider status/recipient/amount/txid and retry idempotency. Records creator payables but does not disburse them; GHC tips remain disabled. Paid seller status now requires provider reconciliation.',
  '20261022010112_ghc_tip_and_creator_reward_atomic_settlement.sql': 'Financially critical: review ledger signatures and existing schema; canonical two-party transfer locks, precision/idempotency guards, atomic GHC tips and funded creator reward pool require disposable PostgreSQL and Testnet concurrency tests. GHC tip feature flag stays off until verification; reward pool requires explicit operator allowlist and funded ledger balance.',
  '20261022010113_pi_a2u_sdk_execution_orchestration.sql': 'Financially critical: review official pi-backend SDK integration against the exact Testnet schema. Test interrupted/retried A2U, unrelated incomplete payments, sequence lease expiry, duplicate requests and verified recipient/amount/txid on Testnet before enabling.',
  '20261022010114_ghc_atomic_seller_payout_settlement.sql': 'Financially critical: GHC seller payouts debit a configured funded treasury and credit the seller atomically. Review ledger schema/eligible-order rules and concurrency/idempotency on disposable PostgreSQL and Testnet. Keep disabled until treasury is funded and verified.',
  '20261022010115_paystack_ngn_beneficiaries_and_payouts.sql': 'Financially critical provider integration: validate Paystack Test Mode, signed webhook/reconciliation, duplicate/out-of-order events, RLS/grants, obligation reservation and concurrent requests on disposable PostgreSQL. This does not create NGN proceeds from GHC/PI; keep transfers disabled until an audited NGN revenue source exists.',
  '20261022010091_company_revenue_event_journal.sql': 'Financial accounting foundation: validate immutable journal permissions, provider-event/idempotency conflicts, refund direction, integer-minor-unit handling and service-role RPC execution on disposable PostgreSQL. Not integrated with payment flows and not deployment approval.',
  '20261022010094_pi_payment_intent_idempotency_lookup.sql': 'New payment-intent idempotency RPC; review service-role ACLs and unique-index behavior, apply only after target history reconciliation, and test duplicate/concurrent creation on disposable PostgreSQL before deploying the calling code.',
  '20261022010095_pi_payment_intent_atomic_transitions.sql': 'Financially critical row-lock RPCs for provider binding and payment status transitions. Review transition matrix, RLS/grants, unique provider/txid conflicts and concurrent approve/complete/recovery tests on disposable PostgreSQL and Testnet before deploying callers.',
  '20261022010097_gh_social_canonical_visibility.sql': 'Security-sensitive additive feed/comment RPCs; validate schema, grants, mutual-follow and community membership policy, stable cursors, and cross-account denial on disposable PostgreSQL and Testnet before applying.',
  '20261022010098_gh_social_engagement_write_integrity.sql': 'Security-sensitive durable vote/reaction/comment/save/share write-path repair. Review all RPC signatures and table columns, run disposable PostgreSQL concurrency/idempotency tests, reconcile counters, and validate two-account visibility/ownership on Testnet before applying.',
  '20261110100001_withdrawal_rpc_acl_and_recovery_atomicity.sql': 'Run #246 security repair. Equivalent source SQL was applied and postflight-verified on GH Connect Testnet on 2026-11-10 under MCP migration record withdrawal_rpc_acl_and_recovery_atomicity (generated version 20261110085344). The canonical filename/version is NOT recorded under its original version; reconcile CLI history before any future db push. Does not execute Pi transfers.',
  '20261110110001_wallet_recovery_reset_lock_race_guard.sql': 'Run #249 additive recovery race guard. Equivalent source SQL was applied and postflight-verified on GH Connect Testnet on 2026-11-10 under MCP migration record wallet_recovery_reset_lock_race_guard (generated version 20261110085351). The canonical filename/version is NOT recorded under its original version; reconcile CLI history before any future db push. Disposable PostgreSQL concurrency testing remains outstanding.',
  '20261128150001_run517_preserve_first_payout_failure_code.sql': 'Run #517 diagnostics. REVIEW_REQUIRED: redefines gh_pi_earnings_payout_end_execution so a blocked retry never overwrites the first specific failure_code with the generic operator-reconciliation lock code. All other behaviour is unchanged; service_role only. Apply after reconciling the Testnet migration history.',
  '20261129120001_run520_payout_failure_auto_refund.sql': 'Run #520 Pi payout failure auto refund. REVIEW_REQUIRED: immediate release of a payout that failed before Pi created a payment, plus stale-request auto-resolution (no provider payment id only; dry run by default). service_role only; ledger release is idempotent. Not applied by the delivering run.',
  '20261129100001_run518_service_role_select_grants.sql': 'Run #518 server-role read grants. REVIEW_REQUIRED: SELECT-only grant to service_role on 27 tables the app reads over REST (Testnet permission-denied 503s). Operator applied the same GRANT manually on Testnet 2026-11-29; postflight with the audit query in docs/RUN518 is pending. No anon/authenticated change, no writes.',
  '20261128120001_run516_pi_earnings_end_execution_unstarted.sql': 'Run #516 payout recovery. REVIEW_REQUIRED: service_role-only RPC that returns a first-attempt payout request to reserved when it failed before Pi was asked to create a payment (no provider payment id, txid or receipt, execution_attempts <= 1, both leases held). It never releases or credits the reservation. Apply only after reconciling the Testnet migration history; until applied the execute route falls back to the conservative uncertain handling.',
  '20261111120001_pi_earnings_release_stale_incomplete.sql': 'Run #291 payout-recovery safety correction. REVIEW_REQUIRED: only never-started Testnet reservations may be self-released. Processing/uncertain requests remain held because a missing persisted Pi payment ID does not prove that no provider payment was created. Verify the exact target migration history, service_role-only ACL, and reserve-release idempotency before applying; never use this RPC to clear uncertain payouts.',
  '20261111131500_run285_durable_message_reactions.sql': 'Run #285 durable message reactions. Additive server-only table and membership-checked SECURITY DEFINER RPC. REVIEW_REQUIRED: the current Testnet ledger has 29 applied entries without exact source files in the supplied archive. Do not apply until exact historical source restoration, disposable PostgreSQL clean replay, RLS/grant checks, and concurrent toggle tests pass.',
  '20261114100001_gh_feed_preferences_durable.sql': 'Run #308 Phase 5 durable feed preferences. Account-keyed JSONB preference store, deny-client RLS policy, bounded service_role-only read/write RPCs. REVIEW_REQUIRED: reconcile exact target migration history, validate clean replay and grants on disposable PostgreSQL, then Testnet preference isolation/two-account cross-device tests before deploying callers; no Mainnet application without separate approval.',
  '20261116045934_pi_wallet_scope_consent_provider_address_discovery.sql': 'Run #302 Pi wallet_address scope consent without a pre-known address. Adds wallet_scope_verified_at, lets payout authorization rest on a server-verified scope grant (Pi /v2/me credentials.scopes), and adopts Pi PaymentDTO.to_address as the destination at first payout. Applied to Supabase Testnet on 2026-11-16 after prerequisite 20261110125500; remains REVIEW_REQUIRED for live provider/Preview acceptance and any Mainnet consideration. Never db push. Legacy UID-only rows must re-consent.',
  '20261118194252_testnet_a2u_network_fence.sql': 'RUN352 Testnet-only network fence for Pi A2U payout ledgers. Applied to GH Connect Supabase Testnet on 2026-11-18; sets Pi Testnet defaults, NOT NULL, and CHECK constraints on earnings payout requests, cashback A2U payouts, and A2U executions. Keep REVIEW_REQUIRED for every other target; do not replay on Testnet or apply to Mainnet. This is a database boundary, not payout authorization or production approval.',
  '20261125120000_run396_pi_payout_history_rpc.sql': 'Run #396 adds a read-only owner-scoped Pi payout history RPC for the Wallet UI. REVIEW_REQUIRED: validate clean replay, fixed search_path, service_role-only execution, row ownership isolation, bounded result count and no sensitive destination/idempotency leakage on disposable PostgreSQL before target-history reconciliation and explicit Testnet approval. Does not alter balances or payout state.',
  '20261126090001_run429_durable_community_invitations.sql': 'RUN429 adds durable community invitations using the canonical gh_communities/gh_community_members domain. REVIEW_REQUIRED: validate clean replay on disposable PostgreSQL, exact Testnet migration-history reconciliation, service_role-only RPC ACLs, RLS deny-client behavior, reciprocal block checks, duplicate/expiry/idempotency semantics, member-count invariants, notification dedupe and two-account invite/accept/decline tests. Acceptance grants Community membership only; Chat remains a separate grant. Not applied to any Supabase project; do not apply to Mainnet.',
  '20261201170300_run543_community_outgoing_join_requests.sql': 'RUN543 outgoing Community join-request list and cancellation RPCs. REVIEW_REQUIRED: validate pending/approved/cancel race behavior, owner scoping, role/ACL/search_path, and exact gh_community_members constraints on disposable PostgreSQL and Testnet. The functions are called only by authenticated server routes and execution is service_role-only. Do not apply until migration history is reconciled.',
  '20261203190000_run594_atomic_matching_block_boundary.sql': 'RUN594 matching/block atomic boundary. REVIEW_REQUIRED: validate pair advisory-lock ordering across match signals and block writes, both-direction block denial, self-pair rejection, duplicate/retry semantics, transaction rollback and service_role-only ACLs on disposable PostgreSQL. Reconcile target migration history before any Testnet application; do not apply during Phases 7–10.',
  '20261203200000_run596_phase7_search_keyset.sql': 'RUN596 server-authoritative search keyset pagination. REVIEW_REQUIRED: validate signed actor/query/category-scoped cursors, expiry/tamper rejection, deterministic timestamp/id ordering, visibility filters, bounded page sizes, query plans/indexes and RPC grants on disposable PostgreSQL. Verify two-account privacy and stable pagination on Testnet after explicit migration approval; do not apply during Phases 7–10.',
  '20261203210000_run597_search_mute_privacy.sql': 'RUN597 adds muted-author exclusion to people/posts/videos/creator search RPCs. REVIEW_REQUIRED: validate mute and bilateral block combinations, follower/public visibility, cursor stability, SQL plan/index impact and service_role-only ACLs on disposable PostgreSQL; run two-account mute/unmute privacy acceptance on Testnet after explicit approval. Do not apply during Phases 7–10.',
  '20261205120000_phaseB_creator_research_premium_entitlements.sql': 'Phase B additive Creator Pro, Research Pro and OpenMind AI Premium entitlements. REVIEW_REQUIRED: verify the subscription backfill only touches verified active/trialing service-573 subscriptions; rehearse against the exact PostgreSQL 17 target schema; confirm membership rows remain untouched; test entitlement expiry and service-role-only reads before explicit operator approval.',
  '20261205100000_phaseA_premium_service_entitlements.sql': 'Phase A GreenHaven Premium subscription ledger and private curation collections. REVIEW_REQUIRED: validate RLS, service-role-only grants, gh_posts foreign-key compatibility, unique provider references, and clean replay on disposable PostgreSQL; reconcile Testnet history before explicit approval. Not applied.',
  '20261205120000_phaseB_creator_research_premium_entitlements.sql': 'Phase B additive Creator Pro and Research Pro entitlements. REVIEW_REQUIRED: verify entitlement backfill only widens verified active/trialing service-573 rows, confirm timestamp/period predicates and array uniqueness on PostgreSQL, and reconcile Testnet migration history before explicit approval. Not applied.',
  '20261203220000_run598_phase7_matching_transactional_outbox.sql': 'RUN598 transactional matching notification outbox. REVIEW_REQUIRED: validate same-transaction signal/event enqueue, event uniqueness, lease claim/heartbeat/ack/fail/replay fencing, retry/backoff/dead-letter behavior, stale signal suppression, block suppression, mutual-match dual-recipient delivery and worker secret authorization on disposable PostgreSQL. Reconcile schema and migration history before any Testnet application; keep migrations unapplied until after Phase 10.',
  '20261207120000_run642_social_privacy_list_rpcs.sql': 'RUN642 service-role-only SECURITY DEFINER list RPCs for block and restrict state. REVIEW_REQUIRED and unapplied: validate exact ghc_user_blocks/gh_user_restricts schema, pinned search_path, service_role-only execute grants, client role revocations, actor-scoped bounded 1000-row projections, and behavior with underlying deny-client RLS intact; client SELECT remains revoked and no direct table grant is added or widened by this migration (existing service_role privileges remain unchanged). Exercise owner/non-owner actor IDs, empty lists, malformed user IDs, pagination ceiling, concurrent block/unblock changes and rollback on disposable PostgreSQL before applying.',
  '20261207110000_run641_messaging_scheduler_expiry.sql': 'RUN641 scheduled-message queue and disappearing-message lifecycle. REVIEW_REQUIRED and unapplied: rehearse clean replay against exact gh_conversations/gh_conversation_members/gh_messages schemas; verify RLS deny-client, service_role-only function ACLs and fixed search_path; test schedule idempotency conflicts, 30-day bounds, active membership, lease expiry/reclaim, duplicate delivery after worker crash, privacy/block changes before send, retry/dead-letter, cancel-vs-claim races, expiry batch locking, redaction semantics and concurrent expiry workers. Storage object deletion is explicitly outside this migration and requires a separate verified lifecycle worker. Enable GH_MESSAGING_SCHEDULED_ENABLED/GH_MESSAGING_EXPIRY_ENABLED only after migration application and worker scheduling are verified.',
  '20261214150000_profile_visibility_and_follow_integrity.sql': 'Applied to Testnet under generated remote version 20261214141224 / profile_visibility_and_follow_integrity. Adds the canonical profile visibility helper, reciprocal-match visibility, media authorization enforcement, and onboarded-target validation for follows. The live helper, media authorization and follow function were verified after application. Do not replay or promote to Mainnet.',
  '20261214193426_run733_testnet_community_rpc_restore.sql': 'RUN733 Testnet Community RPC restoration and private media bucket. Applied only to Testnet under exact remote version 20261214193426. Restores the API-compatible member directory and announcement/event/resource mutation RPCs; preserves service_role-only execution and the private 50 MiB media bucket. Do not replay or promote to Mainnet.',
  '20261215100000_run737_testnet_daily_claim_identity_pending_contract.sql': 'RUN737 Testnet daily-claim identity eligibility and pending-response contract. Applied only to Testnet under exact remote version 20261215164503. Enforces canonical Pi identity onboarding and account restrictions and returns the 48-hour pending/redemption response. Do not replay or promote to Mainnet.',
  '20261215180000_run739_testnet_curation_reward_issuance_guard.sql': 'RUN739 Testnet curation reward issuance guard. Allows only a matching in-progress claim, an active upvote on a live post, validated server metadata and remaining daily cap. Referral rewards require a matching pending reward row. Testnet-only; no Mainnet issuance policy is changed.',
  '20261216033517_testnet_messaging_conversation_service_role_write_grants.sql': 'Testnet-only service_role INSERT/UPDATE grant for the messaging conversation upsert path. Recorded as applied in the live Testnet history; it does not grant INSERT on gh_messages. Do not replay or apply to Mainnet.',
}

function classify(file) {
  if (mainnetOnly.has(file)) return 'MAINNET_ONLY'
  if (proposals.has(file)) return 'PROPOSAL'
  if (requiresApproval.has(file)) return 'REQUIRES_APPROVAL'
  if (reviewRequired.has(file)) return 'REVIEW_REQUIRED'
  return 'REQUIRED'
}
function orderKey(file) {
  const date = (file.match(/^(\d{8})/) || [,'99999999'])[1]
  const digits = (file.match(/^(\d+)/) || [,''])[1]
  // For same-day migrations, order timestamped IDs before date-only IDs.
  return `${date}-${digits.length > 8 ? '0' : '1'}-${digits}-${file}`
}

const testnetFiles = readdirSync(migrationDir).filter((file) => file.endsWith('.sql'))
const mainnetFiles = readdirSync(mainnetMigrationDir).filter((file) => file.endsWith('.sql'))
const crossDirectoryDuplicates = testnetFiles.filter((file) => mainnetFiles.includes(file))
if (crossDirectoryDuplicates.length) throw new Error(`Migration filenames appear in both environment directories: ${crossDirectoryDuplicates.join(', ')}`)
const files = [...testnetFiles, ...mainnetFiles].sort((a, b) => orderKey(a).localeCompare(orderKey(b)))
if (!files.length) throw new Error(`No SQL migrations found in ${migrationDir}`)
const duplicates = files.filter((file, index) => index > 0 && file === files[index - 1])
if (duplicates.length) throw new Error(`Duplicate migration names: ${duplicates.join(', ')}`)
const versions = new Map()
for (const file of files) {
  const version = (file.match(/^(\d+)_/) || [,''])[1]
  if (!version) throw new Error(`Migration filename has no numeric version prefix: ${file}`)
  const group = versions.get(version) ?? []
  group.push(file)
  versions.set(version, group)
}
const duplicateVersions = [...versions.entries()].filter(([, group]) => group.length > 1)
if (duplicateVersions.length && !diagnosticWrite) throw new Error(`Duplicate Supabase migration version prefixes: ${duplicateVersions.map(([version, group]) => `${version} => ${group.join(', ')}`).join('; ')}`)
for (const file of [...mainnetOnly, ...proposals, ...requiresApproval, ...reviewRequired]) {
  if (!files.includes(file)) throw new Error(`Classified migration missing from disk: ${file}`)
}

const counts = Object.fromEntries(['REQUIRED', 'REQUIRES_APPROVAL', 'PROPOSAL', 'REVIEW_REQUIRED', 'MAINNET_ONLY'].map((kind) => [kind, files.filter((file) => classify(file) === kind).length]))
const checklistRows = files.map((file, index) => {
  const kind = classify(file)
  const note = file === '20261213170000_run732_messaging_server_write_acl.sql'
    ? 'Superseded for Testnet: conversation grants are already applied and RUN757 supplies the missing gh_messages INSERT. Do not replay this older migration out of order.'
    : file === '20261224110000_run757_testnet_messaging_message_insert_grant.sql'
    ? 'Testnet-only forward repair: grants INSERT on gh_messages to service_role only; RLS remains enabled and client writes stay denied. Hold for CI and explicit operator approval.'
    : file === '20261216033517_testnet_messaging_conversation_service_role_write_grants.sql'
    ? 'Testnet-only service_role INSERT/UPDATE grant for the messaging conversation upsert path. Applied to Testnet; it does not grant gh_messages INSERT. Do not replay or apply to Mainnet.'
    : file === '20261216031219_run744_testnet_premium_curation_post_fk_index.sql'
    ? 'Testnet-only index; already applied to Testnet; do not apply to Mainnet.'
    : file === '20261107180001_marketplace_sku_variants_atomic_inventory.sql'
    ? 'REVIEW_REQUIRED; do not enable finite-stock variant sales until validation.'
    : file === '20261107190001_marketplace_fulfilment_tracking_timeline.sql'
      ? 'REVIEW_REQUIRED; fulfilment migration remains held for validation.'
      : kind === 'MAINNET_ONLY'
        ? 'Mainnet-only; never apply to Testnet.'
        : 'Review dependencies and target history before applying.'
  return `| ${index + 1} | \`${file}\` | ${kind} | ${note} |`
}).join('\n')
const blockerNote = duplicateVersions.length ? `\n\n**INVENTORY BLOCKED:** Duplicate Supabase migration version prefixes were found: ${duplicateVersions.map(([version, group]) => `\`${version}\` (${group.join(', ')})`).join('; ')}. This inventory is diagnostic only; do not apply migrations until these identifiers and remote history are reviewed.\n` : ''
const checklist = `# GreenHaven — Migration Checklist (generated source inventory)

**Generated by:** scripts/generate-migration-inventory.mjs (deterministic; no timestamp)
**Canonical paths:** \`supabase/migrations/*.sql\` plus isolated \`supabase/migrations-mainnet/*.sql\`
**Testnet on-disk count:** **${testnetFiles.length}**
**Total source SQL count:** **${files.length}**
**Classification:** REQUIRED **${counts.REQUIRED}** · REQUIRES_APPROVAL **${counts.REQUIRES_APPROVAL}** · PROPOSAL **${counts.PROPOSAL}** · REVIEW_REQUIRED **${counts.REVIEW_REQUIRED}** · MAINNET_ONLY **${counts.MAINNET_ONLY}**

${blockerNote}
This inventory records repository migration sources only. It does **not** prove that any migration has been applied to Testnet or Mainnet.

## Apply policy

| Class | Action |
|---|---|
| REQUIRED | Candidate only; reconcile target history and validate before application. |
| REQUIRES_APPROVAL | Hold for explicit product and security approval. |
| PROPOSAL | Do not apply without written approval. |
| REVIEW_REQUIRED | Validate dependencies, security, concurrency, and target compatibility first. |
| MAINNET_ONLY | Apply only to the isolated Mainnet database; never apply to Testnet. |

## Inventory

| # | File | Class | Notes |
|---:|---|---|---|
${checklistRows}

## Environment boundary

Mainnet and Testnet migration histories must be reconciled independently. Never bulk-apply this inventory or use \`supabase db push\` while any migration is held for review or approval.
`

const manifest = `GH-CONNECT VERIFIED SOURCE MANIFEST\n==================================\ninventory_status=${duplicateVersions.length ? 'BLOCKED_DUPLICATE_VERSION_PREFIXES' : 'OK'}\nduplicate_version_prefixes=${duplicateVersions.map(([version]) => version).join(',')}\nproject_version=${JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version}\nmanifest_format_version=1\ncanonical_migrations=${testnetFiles.length}
mainnet_only_migrations=${mainnetFiles.length}
source_migrations_total=${files.length}\nclassification_required=${counts.REQUIRED}\nclassification_requires_approval=${counts.REQUIRES_APPROVAL}\nclassification_proposal=${counts.PROPOSAL}\nclassification_review_required=${counts.REVIEW_REQUIRED}\nclassification_mainnet_only=${counts.MAINNET_ONLY}\nsource=supabase/migrations/*.sql + supabase/migrations-mainnet/*.sql\n\nIMPORTANT: This manifest inventories repository files only. It does NOT prove migrations are applied to any Supabase project.\n\nCLASSIFICATION_POLICY:\n  REQUIRED            = candidate for operator review; reconcile target schema/history before applying\n  REQUIRES_APPROVAL   = product/security review before apply\n  PROPOSAL            = do NOT apply without explicit written approval\n  REVIEW_REQUIRED     = unreconciled or sequencing-sensitive; validate on disposable PostgreSQL first\n  MAINNET_ONLY        = apply only to the dedicated Mainnet database after explicit approval; never apply to Testnet\n\nAPPLICATION_GUARD: Supabase CLI does not enforce this classification metadata. Do not run db push while any pending migration is unreviewed, a proposal, or awaiting approval.\n\nALL_MIGRATIONS_ORDERED_FOR_REVIEW:\n${files.map((file) => `[${classify(file)}] size=${statSync(migrationPath(file)).size} path=${mainnetOnly.has(file) ? 'supabase/migrations-mainnet' : 'supabase/migrations'}/${file}`).join('\n')}\n`

const sourceManifestPath = join(root, 'MIGRATION-SOURCE-MANIFEST.csv')
const sourceManifest = `filename,classification,bytes\n${files.map((file) => `${file},${classify(file)},${statSync(migrationPath(file)).size}`).join('\n')}\n`
const applyRows = files.map((file, index) => {
  const kind = classify(file)
  const action = file === '20261213170000_run732_messaging_server_write_acl.sql' ? 'SUPERSEDED_DO_NOT_REPLAY' : kind === 'MAINNET_ONLY' ? 'DO_NOT_APPLY_TESTNET' : ['20261110182120_community_chat_membership_revocation_and_reconciliation.sql','20261110183004_community_server_filter_search_reconciliation.sql','20261110185525_story_idempotent_create_and_owned_media_guard.sql','20261110185528_story_read_path_and_viewer_roster_indexes.sql','20261110190531_post_create_idempotent_owner_and_payload_guard.sql','20261110193134_social_feed_profile_rpc_search_path_hardening.sql','20261111064320_gh_direct_call_tables_foundation.sql','20261122133100_gh_call_sessions_conversation_fk_index.sql','20261111064321_call_pair_lock_order_and_retry_safety.sql','20261111064446_call_expiry_sweeper_before_start.sql','20261111064542_call_expiry_sweeper_pair_lock_order.sql','20261116045934_pi_wallet_scope_consent_provider_address_discovery.sql','20261116171144_gh_research_studio_public_forms.sql','20261118033839_revoke_client_select_on_server_only_tables.sql','20261118194252_testnet_a2u_network_fence.sql','20261123145603_gh_identity_session_service_role_grants.sql','20261124110000_run384_research_foreign_key_indexes.sql','20261124120000_run384_server_rest_table_grants.sql','20261124143000_run390_marketplace_membership_feed_read_grants.sql','20261124150000_run388_research_atomic_schedule_quota.sql','20261125120000_run396_pi_payout_history_rpc.sql','20261125130000_run397_testnet_registration_bonus_100_pi.sql','20261125150000_run405_registration_backfill_account_discovery.sql','20261126090001_run429_durable_community_invitations.sql','20261125140000_run397_referral_quality_caps_and_summary.sql','20261125160000_run406_server_read_privilege_reconciliation.sql','20261212170000_run701_pi_subscription_service_631.sql','20261212180000_run702_testnet_schema_reconciliation.sql','20261212190000_run701_platform_and_community_membership_statistics.sql','20261124095500_run383_identity_privacy_service_role_grants.sql','20261125130000_run397_testnet_registration_bonus_100_pi.sql','20261125160000_run406_server_read_privilege_reconciliation.sql','20261125140000_run397_referral_quality_caps_and_summary.sql','20261125090000_run407_service_role_earnings_ledger_privileges.sql','20261124110000_run384_research_foreign_key_indexes.sql','20261124120000_run384_server_rest_table_grants.sql','20261124143000_run390_marketplace_membership_feed_read_grants.sql','20261124150000_run388_research_atomic_schedule_quota.sql','20261125120000_run396_pi_payout_history_rpc.sql','20261125150000_run405_registration_backfill_account_discovery.sql','20261126090001_run429_durable_community_invitations.sql','20261128150001_run517_preserve_first_payout_failure_code.sql','20261128120001_run516_pi_earnings_end_execution_unstarted.sql','20261129100001_run518_service_role_select_grants.sql','20261129130001_platform_checkout_pi_internal_spend.sql','20261129140001_platform_checkout_internal_refunds.sql','20261201170300_run543_community_outgoing_join_requests.sql','20261201170400_run544_durable_community_polls.sql','20261202190000_run566_social_notification_keyset_pagination.sql','20261203090001_gh_post_feed_view_counts.sql','20261203100001_run573_engagement_roster_pagination.sql','20261203110001_run574_unique_post_viewers.sql','20261203190000_run594_atomic_matching_block_boundary.sql','20261203200000_run596_phase7_search_keyset.sql','20261203210000_run597_search_mute_privacy.sql','20261203220000_run598_phase7_matching_transactional_outbox.sql','20261207120000_run642_social_privacy_list_rpcs.sql','20261207140000_run645_referral_attribution_concurrency.sql','20261205100000_phaseA_premium_service_entitlements.sql','20261205120000_phaseB_creator_research_premium_entitlements.sql','20261204120000_run616_community_chat_membership_automation.sql','20261207110000_run641_messaging_scheduler_expiry.sql','20261214150000_profile_visibility_and_follow_integrity.sql','20261214193426_run733_testnet_community_rpc_restore.sql','20261215100000_run737_testnet_daily_claim_identity_pending_contract.sql','20261215180000_run739_testnet_curation_reward_issuance_guard.sql', '20261216031219_run744_testnet_premium_curation_post_fk_index.sql','20261216033517_testnet_messaging_conversation_service_role_write_grants.sql','20261216080719_gh_profile_media_history_authorization.sql','20261216080909_gh_profile_media_privacy_alignment.sql'].includes(file) ? 'APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS' : file === '20261108120001_gh_community_server_filter_search.sql' ? 'SUPERSEDED_BY_COMMUNITY_SEARCH_TESTNET_PATCH_HOLD_OTHER_TARGETS' : kind === 'REQUIRED' ? 'REVIEW_THEN_APPLY' : kind === 'REQUIRES_APPROVAL' ? 'HOLD_APPROVAL' : kind === 'PROPOSAL' ? 'DO_NOT_APPLY' : 'HOLD_VALIDATION'
  return `| ${index + 1} | \`${file}\` | ${kind} | ${action} |`
}).join('\n')
const applyOrderPath = join(root, 'supabase', 'TESTNET_APPLY_ORDER.md')
const applyOrder = `# GreenHaven Testnet migration review order\n\n**Generated from:** \`supabase/migrations/*.sql\`, \`supabase/migrations-mainnet/*.sql\`, and the canonical classification policy in \`scripts/generate-migration-inventory.mjs\`.\n**Current source inventory:** ${files.length} migrations.\n\n> **This is a review order, not permission to apply.** It does not prove remote migration history, database compatibility, or Testnet/Mainnet readiness. Never run \`supabase db push\` while any pending migration is held for review, approval, validation, or marked proposal. Supabase CLI does not enforce these classifications.

## Current Testnet application overlay — RUN443 (26 November 2026)

Target: \`jhlsjnmfpakvibuuoygx\`, PostgreSQL 17.12. Seven operations were applied across RUN442/RUN443. RUN442: RUN384 FK indexes \`20261126153605\` (17/17), RUN384 server REST grants \`20261126153609\` (13/13), RUN390 read grants \`20261126153614\`. RUN443: RUN388 quota RPC \`20261126161545\`, RUN396 payout history \`20261126161553\`, RUN405 account-discovery replacement \`20261126161603\`, RUN429 Community invitations with RUN441 lock-order correction \`20261126161651\`. Testnet history: 247 rows, 246 distinct names; duplicate RUN406 remains. Generated versions differ from source timestamps; do not replay, run db push, repair or hand-edit history until row-by-row reconciliation. RUN405 backfill was not invoked. RUN429 two-connection concurrency rehearsal remains outstanding. See \`docs/RUN443-TESTNET-MIGRATION-APPLICATION-REPORT-2026-11-26.md\`. Mainnet was not accessed.

## Current Testnet application overlay — RUN657 (8 December 2026)\n\nTarget: \`jhlsjnmfpakvibuuoygx\`, PostgreSQL 17.12. The initial RUN657 overlay applied eleven post-RUN572 migrations (see \`docs/testnet/RUN657-TESTNET-APPLICATION-REPORT-2026-12-08.md\`). A subsequent Testnet-only follow-up applied RUN641 under remote migration version \`20261208051559\`; do not replay the local source timestamp or edit migration history. Twelve post-RUN572 migrations are therefore recorded as applied across the initial overlay and follow-up. Six migrations remain held: RUN644, RUN648, RUN649, RUN650, RUN655 and RUN656. RUN655/RUN656 still require PostgreSQL 17 integration and concurrency acceptance. Reconcile source-to-remote version/name/effect mappings before any further application. Mainnet was not accessed; payout execution remains disabled.\n\n## Current Testnet follow-up — RUN701 / RUN702 (12 December 2026)\n\nRUN701 is recorded in the live Testnet history as remote version 20261212172733 / run701_pi_subscription_service_631, mapped to source 20261212170000_run701_pi_subscription_service_631.sql. RUN702 is recorded as remote version 20261212172826 / run702_testnet_schema_reconciliation, mapped to source 20261212180000_run702_testnet_schema_reconciliation.sql. These exact aliases are stored in config/migration-reconciliation-policy.json; do not replay either migration or repair their history. The aliases reconcile identity only and do not replace SQL checksum/effect review. RUN701 membership statistics is recorded as remote version 20261212203721 / 20261212190000_run701_platform_and_community_membership_statistics, mapped to source 20261212190000_run701_platform_and_community_membership_statistics.sql. Its exact alias is also explicit; do not replay it. Identity mapping does not prove SQL checksum/effect equivalence.\n\n## Current Testnet profile-access follow-up — 14 December 2026\n\nThe profile visibility and follow-integrity migration is recorded in live Testnet history under generated remote version 20261214141224 / profile_visibility_and_follow_integrity, mapped to source 20261214150000_profile_visibility_and_follow_integrity.sql. The migration was applied only to Testnet and the helper, media authorization and follow-target validation were verified. Do not replay it or promote it to Mainnet; the alias records identity, not independent checksum/effect equivalence.\n\n## Current Testnet messaging write-grant repair — RUN757 (24 December 2026)

A read-only privilege audit found \`service_role\` can read \`public.gh_messages\` but cannot insert into it on Testnet. Mainnet has the insert grant. Testnet already has the conversation INSERT/UPDATE grant from \`20261216033517_testnet_messaging_conversation_service_role_write_grants.sql\`; that migration does not grant message INSERT. The client roles remain denied and \`gh_messages\` RLS is enabled.

RUN757 is a forward-only Testnet migration that grants **INSERT only** on \`public.gh_messages\` to \`service_role\`. It does not grant UPDATE/DELETE, alter RLS, or grant client access. The older RUN732 source migration is marked \`SUPERSEDED_DO_NOT_REPLAY\`: its conversation grant is already applied through the Testnet-specific migration, and RUN757 supplies the missing message-insert effect. Do not replay RUN732 out of order.

This is a source migration and review record only. The live Testnet database has not been changed by this audit. Apply RUN757 only after CI, backup, and explicit operator approval through the controlled migration process.

## Required operator procedure\n\n1. Export and verify a restorable backup of the target project.\n2. Reconcile \`supabase migration list\` with the target project's migration history; investigate every missing, extra, or divergent version.\n3. Validate each candidate against the exact target schema on a disposable PostgreSQL database.\n4. Apply one approved migration at a time to Testnet, then run its read-only postflight and feature-specific tests.\n5. Keep provider, payout, wallet, GHC, Pi, and Mainnet features disabled until their independent financial/provider gates pass.\n6. Promote to Mainnet only through a separately reviewed release and rollback plan.\n\n## Canonical ordered inventory\n\nThe rows are sorted by the canonical migration identifier for review. Dependencies and approval status take precedence over this display order.\n\n| # | Migration | Classification | Operator action |\n|---:|---|---|---|\n${applyRows}\n\n## Classification meanings\n\n- \`REQUIRED\`: candidate only; review schema/history and test on disposable PostgreSQL/Testnet before explicit approval.\n- \`REVIEW_REQUIRED\`: hold until its named dependency, security, concurrency, and provider checks are completed.\n- \`REQUIRES_APPROVAL\`: hold for explicit product/security approval.\n- \`PROPOSAL\`: do not apply without explicit written approval.\n\n**Never infer applied status from filename order, repository presence, static checks, or this document. Testnet and Mainnet histories must be reconciled independently.**

- \`SUPERSEDED_DO_NOT_REPLAY\`: a historical source migration whose effects are covered by named applied/replacement migrations; never apply it out of order.
- \`REVIEW_THEN_APPLY\`: a candidate only; apply after CI, backup, target-history reconciliation, and explicit operator approval.\n`
const outputs = [[checklistPath, checklist], [manifestPath, manifest], [sourceManifestPath, sourceManifest], [applyOrderPath, applyOrder]]
let drift = false
for (const [path, content] of outputs) {
  let existing = ''
  try { existing = readFileSync(path, 'utf8') } catch {}
  let checklistIsConsistent = false
  if (path === checklistPath && existing) {
    const rowMatches = [...existing.matchAll(/^\|\s*\d+\s*\|\s*`([^`]+\.sql)`\s*\|\s*([A-Z_]+)\s*\|/gm)]
    const rowMap = new Map(rowMatches.map((match) => [match[1], match[2]]))
    const classificationLine = `**Classification:** REQUIRED **${counts.REQUIRED}** · REQUIRES_APPROVAL **${counts.REQUIRES_APPROVAL}** · PROPOSAL **${counts.PROPOSAL}** · REVIEW_REQUIRED **${counts.REVIEW_REQUIRED}** · MAINNET_ONLY **${counts.MAINNET_ONLY}**`
    const totalCountLine = existing.includes(`**Total source SQL count:** **${files.length}**`)
      || existing.includes(`**Total source SQL count (including isolated Mainnet):** **${files.length}**`)
    checklistIsConsistent = rowMatches.length === files.length
      && files.every((file) => rowMap.get(file) === classify(file))
      && existing.includes(`**Testnet on-disk count:** **${testnetFiles.length}**`)
      && totalCountLine
      && existing.includes(classificationLine)
  }
  if (existing === content || (path === checklistPath && checklistIsConsistent)) {
    console.log(`PASS ${path.slice(root.length + 1)} is synchronized`)
  } else if (checkOnly) {
    console.error(`DRIFT ${path.slice(root.length + 1)} differs from canonical migration inventory`)
    drift = true
  } else if (listOnly) {
    // Read-only listing mode; never rewrites files.
  } else {
    writeFileSync(path, content, 'utf8')
    console.log(`UPDATED ${path.slice(root.length + 1)}`)
  }
}
if (diagnosticWrite && duplicateVersions.length) {
  console.error(`BLOCKED inventory written for diagnosis only; duplicate migration versions: ${duplicateVersions.map(([version]) => version).join(', ')}`)
}
if (listOnly) {
  console.log('\nPer-file classification:')
  for (const file of files) console.log(`  [${classify(file).padEnd(17)}] ${file}`)
}
if (drift) process.exit(1)
console.log(`\nMigration inventory: ${files.length} files — ${JSON.stringify(counts)}`)
