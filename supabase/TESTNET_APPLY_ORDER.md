# GreenHaven Testnet migration review order

**Generated from:** `supabase/migrations/*.sql`, `supabase/migrations-mainnet/*.sql`, and the canonical classification policy in `scripts/generate-migration-inventory.mjs`.
**Current source inventory:** 285 migrations.

> **This is a review order, not permission to apply.** It does not prove remote migration history, database compatibility, or Testnet/Mainnet readiness. Never run `supabase db push` while any pending migration is held for review, approval, validation, or marked proposal. Supabase CLI does not enforce these classifications.

## Current Testnet application overlay — RUN443 (26 November 2026)

Target: `jhlsjnmfpakvibuuoygx`, PostgreSQL 17.12. Seven operations were applied across RUN442/RUN443. RUN442: RUN384 FK indexes `20261126153605` (17/17), RUN384 server REST grants `20261126153609` (13/13), RUN390 read grants `20261126153614`. RUN443: RUN388 quota RPC `20261126161545`, RUN396 payout history `20261126161553`, RUN405 account-discovery replacement `20261126161603`, RUN429 Community invitations with RUN441 lock-order correction `20261126161651`. Testnet history: 247 rows, 246 distinct names; duplicate RUN406 remains. Generated versions differ from source timestamps; do not replay, run db push, repair or hand-edit history until row-by-row reconciliation. RUN405 backfill was not invoked. RUN429 two-connection concurrency rehearsal remains outstanding. See `docs/RUN443-TESTNET-MIGRATION-APPLICATION-REPORT-2026-11-26.md`. Mainnet was not accessed.

## Current Testnet application overlay — RUN657 (8 December 2026)

Target: `jhlsjnmfpakvibuuoygx`, PostgreSQL 17.12. The initial RUN657 overlay applied eleven post-RUN572 migrations (see `docs/testnet/RUN657-TESTNET-APPLICATION-REPORT-2026-12-08.md`). A subsequent Testnet-only follow-up applied RUN641 under remote migration version `20261208051559`; do not replay the local source timestamp or edit migration history. Twelve post-RUN572 migrations are therefore recorded as applied across the initial overlay and follow-up. Six migrations remain held: RUN644, RUN648, RUN649, RUN650, RUN655 and RUN656. RUN655/RUN656 still require PostgreSQL 17 integration and concurrency acceptance. Reconcile source-to-remote version/name/effect mappings before any further application. Mainnet was not accessed; payout execution remains disabled.

## Current Testnet follow-up — RUN701 / RUN702 (12 December 2026)

RUN701 is recorded in the live Testnet history as remote version 20261212172733 / run701_pi_subscription_service_631, mapped to source 20261212170000_run701_pi_subscription_service_631.sql. RUN702 is recorded as remote version 20261212172826 / run702_testnet_schema_reconciliation, mapped to source 20261212180000_run702_testnet_schema_reconciliation.sql. These exact aliases are stored in config/migration-reconciliation-policy.json; do not replay either migration or repair their history. The aliases reconcile identity only and do not replace SQL checksum/effect review. RUN701 membership statistics is recorded as remote version 20261212203721 / 20261212190000_run701_platform_and_community_membership_statistics, mapped to source 20261212190000_run701_platform_and_community_membership_statistics.sql. Its exact alias is also explicit; do not replay it. Identity mapping does not prove SQL checksum/effect equivalence.

## Current Testnet profile-access follow-up — 14 December 2026

The profile visibility and follow-integrity migration is recorded in live Testnet history under generated remote version 20261214141224 / profile_visibility_and_follow_integrity, mapped to source 20261214150000_profile_visibility_and_follow_integrity.sql. The migration was applied only to Testnet and the helper, media authorization and follow-target validation were verified. Do not replay it or promote it to Mainnet; the alias records identity, not independent checksum/effect equivalence.

## Required operator procedure

1. Export and verify a restorable backup of the target project.
2. Reconcile `supabase migration list` with the target project's migration history; investigate every missing, extra, or divergent version.
3. Validate each candidate against the exact target schema on a disposable PostgreSQL database.
4. Apply one approved migration at a time to Testnet, then run its read-only postflight and feature-specific tests.
5. Keep provider, payout, wallet, GHC, Pi, and Mainnet features disabled until their independent financial/provider gates pass.
6. Promote to Mainnet only through a separately reviewed release and rollback plan.

## Canonical ordered inventory

The rows are sorted by the canonical migration identifier for review. Dependencies and approval status take precedence over this display order.

| # | Migration | Classification | Operator action |
|---:|---|---|---|
| 1 | `20261022010001_ghc_economy_ledger.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 2 | `20261022010002_ghc_economy_events_rls.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 3 | `20261022010003_ghc_notification_events.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 4 | `20261022010004_ghc_public_identities.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 5 | `20261022010005_ghc_rls_tighten_events.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 6 | `20261022010006_ghc_transfer_request_rpcs.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 7 | `20261022010007_ghc_account_and_claim.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 8 | `20261022010008_economy_v12_claim_streak_and_population.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 9 | `20261022010009_economy_v12_atomic_daily_claim.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 10 | `20261022010010_economy_v12_telemetry_note.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 11 | `20261022010011_ghc_ledger_spend_rpc.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 12 | `20261022010012_membership_entitlements_and_activity_caps.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 13 | `20261022010013_pi_payment_intents_durable.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 14 | `20261022010014_p0_activity_governor_durable.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 15 | `20261022010015_connection_request_intents.sql` | REQUIRES_APPROVAL | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 16 | `20261022010016_community_join_reasons_proposal.sql` | PROPOSAL | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 17 | `20261022010017_community_governance_log_proposal.sql` | PROPOSAL | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 18 | `20261022010018_ghc_spend_sign_and_idempotency.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 19 | `20261022010019_gh_pi_identities.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 20 | `20261022010020_gh_sessions.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 21 | `20261022010021_gh_step_ups.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 22 | `20261022010022_gh_webauthn_credentials.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 23 | `20261022010023_ghc_wallet_snapshot.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 24 | `20261022010024_marketplace_orders_durable.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 25 | `20261022010025_marketplace_listings_and_list_rpc.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 26 | `20261022010026_verification_requests_durable.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 27 | `20261022010027_gh_messaging_durable.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 28 | `20261022010028_gh_user_profiles_and_progress.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 29 | `20261022010029_ghc_stage_pending.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 30 | `20261022010030_ghc_stage_pending_limits.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 31 | `20261022010031_ghc_ledger_rpc_acl.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 32 | `20261022010032_ghc_user_accounts_rls_lockdown.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 33 | `20261022010033_gh_communities_core.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 34 | `20261022010034_gh_pass5_soft_limits_polls.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 35 | `20261022010035_gh_poll_vote_validate.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 36 | `20261022010036_gh_social_core.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 37 | `20261022010037_gh_poll_vote_authoritative.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 38 | `20261022010038_gh_post_list_feed_order_fix.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 39 | `20261022010039_rpc_acl_lockdown.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 40 | `20261022010040_ghc_withdrawal_requests.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 41 | `20261022010041_gh_reaction_multi_type.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 42 | `20261022010042_gh_content_events.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 43 | `20261022010043_gh_content_attention_read.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 44 | `20261022010044_gh_content_event_access_guard.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 45 | `20261022010045_gh_post_curation.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 46 | `20261022010046_gh_reputation.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 47 | `20261022010047_gh_creator_studio.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 48 | `20261022010048_gh_ad_verification.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 49 | `20261022010049_gh_media_assets.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 50 | `20261022010050_gh_follow_status.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 51 | `20261022010051_gh_social_notifications.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 52 | `20261022010052_gh_search.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 53 | `20261022010053_gh_post_shares.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 54 | `20261022010054_gh_notif_share_type.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 55 | `20261022010055_gh_messaging_edit_pin_prefs.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 56 | `20261022010056_gh_post_archive_quote.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 57 | `20261022010057_ghc_balance_lock_and_spendable.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 58 | `20261022010058_ghc_withdrawal_settle_atomic.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 59 | `20261022010059_ghc_activity_stage_atomic.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 60 | `20261022010060_ghc_activity_stage_lock_align.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 61 | `20261022010061_ghpv_judgment_infrastructure.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 62 | `20261022010062_ghpv_curation_weight_and_settle.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 63 | `20261022010063_gh_post_list_feed_stable_cursor.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 64 | `20261022010064_gh_comment_stable_cursor.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 65 | `20261022010065_ghc_wallet_snapshot_spendable.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 66 | `20261022010066_ghpv_curator_calibration_apply.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 67 | `20261022010067_ghpv_active_weight_set_semantics.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 68 | `20261022010068_ghpv_settlement_engine.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 69 | `20261022010069_match_signals_durable.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 70 | `20261022010070_ghpv_calibration_bounds.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 71 | `20261022010071_ghc_curation_rewards.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 72 | `20261022010072_gh_curation_pipeline_atomic.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 73 | `20261022010073_reputation_event_integrity.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 74 | `20261022010074_curation_self_vote_guard.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 75 | `20261022010075_allow_self_curation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 76 | `20261022010076_daily_claim_48h_lock.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 77 | `20261022010077_ghc_daily_claim_only_issuance.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 78 | `20261022010078_atomic_membership_purchase.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 79 | `20261022010079_atomic_marketplace_inventory_reservation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 80 | `20261022010080_gh_engagement_rosters.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 81 | `20261022010081_marketplace_stale_payment_claim_recovery.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 82 | `20261022010082_membership_orphaned_purchase_recovery.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 83 | `20261022010083_transfer_pair_orphan_recovery.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 84 | `20261022010084_referral_programme.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 85 | `20261022010085_issuance_guard_referral_and_curation_redistribute.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 86 | `20261022010086_curation_redistribute_balance_funded.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 87 | `20261022010087_gh_private_media_references_and_viewer_authz.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 88 | `20261022010088_ghpv_soft_delete_quality_cleanup.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 89 | `20261022010089_gh_comment_media_attachments.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 90 | `20261022010090_ghpv_soft_delete_atomic.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 91 | `20261022010091_company_revenue_event_journal.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 92 | `20261022010092_gh_post_list_feed_curation_fields.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 93 | `20261022010093_ghc_credit_pack_purchase.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 94 | `20261022010094_pi_payment_intent_idempotency_lookup.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 95 | `20261022010095_pi_payment_intent_atomic_transitions.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 96 | `20261022010096_gh_social_notifications_types_extend.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 97 | `20261022010097_gh_social_canonical_visibility.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 98 | `20261022010098_gh_social_engagement_write_integrity.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 99 | `20261022010099_ENSURE_social_engagement_rpcs.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 100 | `20261022010100_pgrst_reload_social_rpcs.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 101 | `20261022010101_gh_content_rewards.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 102 | `20261022010102_gh_profile_content_library.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 103 | `20261022010103_gh_post_reaction_roster_visibility_guard.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 104 | `20261022010104_gh_story_creator_upgrade.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 105 | `20261022010105_gh_messaging_presence_delivery_receipts.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 106 | `20261022010106_gh_story_reactions.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 107 | `20261022010107_gh_post_created_notifications.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 108 | `20261022010108_gh_system_announcements.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 109 | `20261022010109_gh_post_restore_owner_window.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 110 | `20261022010110_gh_lifecycle_payout_quality_foundation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 111 | `20261022010111_gh_verified_tip_settlement_payout_reconciliation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 112 | `20261022010112_ghc_tip_and_creator_reward_atomic_settlement.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 113 | `20261022010113_pi_a2u_sdk_execution_orchestration.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 114 | `20261022010114_ghc_atomic_seller_payout_settlement.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 115 | `20261022010115_paystack_ngn_beneficiaries_and_payouts.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 116 | `20261022120001_gh_marketplace_saved_listings.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 117 | `20261022120002_gh_social_economy_wallet_bridge.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 118 | `20261022120003_gh_social_economy_settlement_projection.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 119 | `20261022120004_gh_social_economy_control_plane.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 120 | `20261022120005_gh_reputation_social_events.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 121 | `20261022130001_marketplace_commerce_v2.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 122 | `20261023000001_membership_payment_reconciliation_v2.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 123 | `20261023010001_ghc_transaction_correlation_envelope.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 124 | `20261023010002_ghc_wallet_v2_authoritative_snapshot.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 125 | `20261023010003_gh_messaging_v2.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 126 | `20261023020001_gh_notification_realtime_event_platform.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 127 | `20261023030001_gh_community_platform_v2.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 128 | `20261023030002_gh_reputation_curation_intelligence_v2.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 129 | `20261023040001_gh_pulse_media_platform_v2.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 130 | `20261023040002_gh_security_control_plane_v2.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 131 | `20261023040003_gh_feed_engagement_batch_v2.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 132 | `20261025010001_gh_community_create_idempotency_guard.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 133 | `20261025090001_backfill_daily_claim_48h_metadata.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 134 | `20261027010001_gh_media_upload_session_immutable_identity.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 135 | `20261027010002_gh_media_asset_create_immutable_identity.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 136 | `20261027010003_gh_media_upload_finalize_identity.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 137 | `20261027010004_ghc_transfer_request_idempotency_intent.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 138 | `20261027010005_ghc_transfer_request_rpc_acl_hardening.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 139 | `20261028010001_ghc_canonical_identity_state_and_race_hardening.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 140 | `20261028160000_marketplace_buyer_confirmation_delivery_gate.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 141 | `20261029010001_pi_cashback_attribution_and_period_ledger.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 142 | `20261029010002_pi_cashback_user_statement_rpc.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 143 | `20261029010003_pi_cashback_period_reconciliation_grace.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 144 | `20261029010004_pi_cashback_testnet_a2u_payouts.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 145 | `20261029010005_pi_identity_wallet_authorization.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 146 | `20261029010006_gh_unified_earnings_ledger.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 147 | `20261029010007_gh_earnings_reward_adapters.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 148 | `20261029010008_pi_cashback_phase5_attribution_reconcile.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 149 | `20261029010009_pi_a2u_shared_orchestration.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 150 | `20261029010010_gh_earnings_available_balance_phase6.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 151 | `20261029010011_gh_earnings_withdrawal_fee_3pct.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 152 | `20261029010012_gh_charity_utility_accounting.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 153 | `20261029010013_pi_cashback_quarterly_0_5pct.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 154 | `20261030010001_registration_bonus_v2_reconciliation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 155 | `20261030010002_pi_earnings_payout_requests.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 156 | `20261030010003_pi_earnings_payout_settlement_recovery.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 157 | `20261030010004_pi_earnings_payout_execution_worker.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 158 | `20261030010005_pi_earnings_payout_worker_lease_heartbeat.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 159 | `20261030010006_pi_earnings_receipt_and_lease_fencing.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 160 | `20261030010007_pi_a2u_shared_sequence_lane.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 161 | `20261030010008_phase7_treasury_reporting_and_case_history.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 162 | `20261030010009_phase20_marketplace_net_proceeds.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 163 | `20261030010010_phase21_marketplace_case_event_journal.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 164 | `20261030010011_phase22_marketplace_adjustments_and_payout_fencing.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 165 | `20261030010012_phase23_treasury_community_reconciliation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 166 | `20261030010013_phase24_financial_exception_detail.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 167 | `20261030010014_phase25_operational_financial_workflows.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 168 | `20261030010015_phase26_operational_execution_paths.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 169 | `20261031010001_gh_community_chat_governance.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 170 | `20261031010002_gh_community_chat_review_membership_order.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 171 | `20261101010001_gh_security_control_plane_retention.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 172 | `20261101090001_pi_wallet_authorization_get_hasmapping_fix.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 173 | `20261101140001_ensure_earnings_payout_policy_fee_bps.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 174 | `20261101150001_fix_notification_list_createdAt_order.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 175 | `20261101160001_harden_notification_rpc_execute_privileges.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 176 | `20261101160002_marketplace_atomic_order_transitions.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 177 | `20261104170001_marketplace_order_read_cleanup_separation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 178 | `20261104180001_gh_community_list_memberships_viewer.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 179 | `20261105160001_pi_wallet_authorization_explicit_consent_only.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 180 | `20261105170001_phase3_earnings_ledger_integrity_hardening.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 181 | `20261105200001_withdrawal_pin_security.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 182 | `20261106080001_gh_reputation_intelligence_refresh_recovery.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 183 | `20261106090001_gh_community_post_feed_canonical.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 184 | `20261106110001_phase1_curation_community_guard_reconciliation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 185 | `20261106123001_phase9_membership_lifecycle_and_renewal_guard.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 186 | `20261106130001_gh_story_view_privacy_and_read_performance.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 187 | `20261106143001_phase9_membership_pi_renewal_strict_provider_guard.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 188 | `20261106150001_marketplace_listing_report_intake.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 189 | `20261106170001_phase8_verified_mission_achievements.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 190 | `20261107120001_withdrawal_pin_recovery_questions.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 191 | `20261107130001_wallet_security_hardening.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 192 | `20261107160001_membership_active_tier_downgrade_guard.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 193 | `20261107170001_phase7_durable_community_governance.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 194 | `20261107180001_marketplace_sku_variants_atomic_inventory.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 195 | `20261107190001_marketplace_fulfilment_tracking_timeline.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 196 | `20261108110001_phase3_wallet_rewards_membership_concurrency_recovery.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 197 | `20261108120001_gh_community_server_filter_search.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 198 | `20261108150001_repair_pin_storage_and_payout_release.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 199 | `20261109100001_gh_messaging_phase1_controls_search.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 200 | `20261110100001_withdrawal_rpc_acl_and_recovery_atomicity.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 201 | `20261110110001_wallet_recovery_reset_lock_race_guard.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 202 | `20261110110002_marketplace_orders_list_rpc_alias_fix.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 203 | `20261110125500_pi_wallet_address_binding_and_verified_a2u_diagnostics.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 204 | `20261110160001_security_definer_rpc_server_only_acl_hardening.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 205 | `20261110170001_function_search_path_hardening.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 206 | `20261110174922_revoke_client_table_write_and_sequence_privileges.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 207 | `20261110180001_remove_verified_duplicate_indexes.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 208 | `20261110182120_community_chat_membership_revocation_and_reconciliation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 209 | `20261110183004_community_server_filter_search_reconciliation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 210 | `20261110185525_story_idempotent_create_and_owned_media_guard.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 211 | `20261110185528_story_read_path_and_viewer_roster_indexes.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 212 | `20261110190001_rls_policy_dedup_and_initplan_optimization.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 213 | `20261110190531_post_create_idempotent_owner_and_payload_guard.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 214 | `20261110193134_social_feed_profile_rpc_search_path_hardening.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 215 | `20261110200001_supporting_foreign_key_indexes.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 216 | `20261110210001_pi_a2u_ecosystem_qualification.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 217 | `20261111064320_gh_direct_call_tables_foundation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 218 | `20261111064321_call_pair_lock_order_and_retry_safety.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 219 | `20261111064446_call_expiry_sweeper_before_start.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 220 | `20261111064542_call_expiry_sweeper_pair_lock_order.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 221 | `20261111120001_pi_earnings_release_stale_incomplete.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 222 | `20261111131500_run285_durable_message_reactions.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 223 | `20261112100001_financial_stale_hold_reaper.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 224 | `20261114100001_gh_feed_preferences_durable.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 225 | `20261116045934_pi_wallet_scope_consent_provider_address_discovery.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 226 | `20261116170409_gh_field_reports_public_intake.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 227 | `20261116171144_gh_research_studio_public_forms.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 228 | `20261116182000_gh_research_intelligence_platform_foundation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 229 | `20261116190000_gh_media_evidence_engine.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 230 | `20261117010001_gh_evidence_scoped_upload_chain_of_custody.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 231 | `20261118033839_revoke_client_select_on_server_only_tables.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 232 | `20261118194252_testnet_a2u_network_fence.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 233 | `20261122133100_gh_call_sessions_conversation_fk_index.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 234 | `20261123145603_gh_identity_session_service_role_grants.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 235 | `20261124095500_run383_identity_privacy_service_role_grants.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 236 | `20261124110000_run384_research_foreign_key_indexes.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 237 | `20261124120000_run384_server_rest_table_grants.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 238 | `20261124143000_run390_marketplace_membership_feed_read_grants.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 239 | `20261124150000_run388_research_atomic_schedule_quota.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 240 | `20261125090000_run407_service_role_earnings_ledger_privileges.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 241 | `20261125120000_run396_pi_payout_history_rpc.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 242 | `20261125130000_run397_testnet_registration_bonus_100_pi.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 243 | `20261125140000_run397_referral_quality_caps_and_summary.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 244 | `20261125150000_run405_registration_backfill_account_discovery.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 245 | `20261125160000_run406_server_read_privilege_reconciliation.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 246 | `20261126090001_run429_durable_community_invitations.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 247 | `20261128120001_run516_pi_earnings_end_execution_unstarted.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 248 | `20261128150001_run517_preserve_first_payout_failure_code.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 249 | `20261129100001_run518_service_role_select_grants.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 250 | `20261129120001_run520_payout_failure_auto_refund.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 251 | `20261129130001_platform_checkout_pi_internal_spend.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 252 | `20261129140001_platform_checkout_internal_refunds.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 253 | `20261201170300_run543_community_outgoing_join_requests.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 254 | `20261201170400_run544_durable_community_polls.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 255 | `20261202190000_run566_social_notification_keyset_pagination.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 256 | `20261203090001_gh_post_feed_view_counts.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 257 | `20261203100001_run573_engagement_roster_pagination.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 258 | `20261203110001_run574_unique_post_viewers.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 259 | `20261203190000_run594_atomic_matching_block_boundary.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 260 | `20261203200000_run596_phase7_search_keyset.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 261 | `20261203210000_run597_search_mute_privacy.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 262 | `20261203220000_run598_phase7_matching_transactional_outbox.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 263 | `20261204120000_run616_community_chat_membership_automation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 264 | `20261205100000_phaseA_premium_service_entitlements.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 265 | `20261205120000_phaseB_creator_research_premium_entitlements.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 266 | `20261207110000_run641_messaging_scheduler_expiry.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 267 | `20261207120000_run642_social_privacy_list_rpcs.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 268 | `20261207130000_run644_community_governance_lifecycle.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 269 | `20261207140000_run645_referral_attribution_concurrency.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 270 | `20261207170000_run648_marketplace_seller_relationships.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 271 | `20261207180000_run649_verified_marketplace_reviews.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 272 | `20261207190000_run650_marketplace_offers_returns_storefront.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 273 | `20261207210000_run655_atomic_social_domain_outbox_producers.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 274 | `20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 275 | `20261211030857_gh_auth_control_plane_durable.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 276 | `20261211164113_gh_auth_control_plane_schema_alignment.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 277 | `20261211220000_run684_mainnet_atomic_pi_marketplace.sql` | MAINNET_ONLY | DO_NOT_APPLY_TESTNET |
| 278 | `20261212170000_run701_pi_subscription_service_631.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 279 | `20261212180000_run702_testnet_schema_reconciliation.sql` | REVIEW_REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 280 | `20261212190000_run701_platform_and_community_membership_statistics.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 281 | `20261213170000_run732_messaging_server_write_acl.sql` | REQUIRED | REVIEW_THEN_APPLY |
| 282 | `20261214150000_profile_visibility_and_follow_integrity.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 283 | `20261214193426_run733_testnet_community_rpc_restore.sql` | REQUIRED | APPLIED_TESTNET_ONLY_HOLD_OTHER_TARGETS |
| 284 | `20261214194142_run733_mainnet_community_media_directory_contract.sql` | MAINNET_ONLY | DO_NOT_APPLY_TESTNET |
| 285 | `20261214202239_run734_mainnet_daily_claim_v12_enablement.sql` | MAINNET_ONLY | DO_NOT_APPLY_TESTNET |

## Classification meanings

- `REQUIRED`: candidate only; review schema/history and test on disposable PostgreSQL/Testnet before explicit approval.
- `REVIEW_REQUIRED`: hold until its named dependency, security, concurrency, and provider checks are completed.
- `REQUIRES_APPROVAL`: hold for explicit product/security approval.
- `PROPOSAL`: do not apply without explicit written approval.

**Never infer applied status from filename order, repository presence, static checks, or this document. Testnet and Mainnet histories must be reconciled independently.**
