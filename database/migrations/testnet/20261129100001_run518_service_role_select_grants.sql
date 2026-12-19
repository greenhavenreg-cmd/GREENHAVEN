-- RUN518 / operator-applied: restore read access for the server role on tables the application queries
-- directly over PostgREST.
--
-- Symptom (Testnet, 28 Nov 2026): Postgres logs showed "permission denied for table ..." for
-- ghc_economy_events, ghc_payment_intents, ghc_transactions and gh_system_announcements, so routes that read
-- them (unread-count, payment intents, wallet, rewards, announcements) returned 503. A read-only audit
-- (has_table_privilege('service_role', ..., 'SELECT')) found 97 public tables without service_role SELECT:
-- every table that relied on Supabase default privileges, as opposed to the explicit grants in RUN384, RUN390,
-- RUN406 and RUN407.
--
-- Scope: only the 27 of those 97 tables that application code reads directly over REST (text scan of app/ and
-- lib/). The other tables are reached through SECURITY DEFINER functions and intentionally stay without direct
-- service_role access. Review again if a new REST read of one of them is added.
--
-- Safety: SELECT only, service_role only. No rows, balances, ledger entries or RLS policies change. anon,
-- authenticated and PUBLIC are not touched. Writes are not granted; a REST write that the application issues
-- against one of these tables would still be denied and must be assessed separately. Idempotent.
--
-- Applied manually on GH Connect Testnet (jhlsjnmfpakvibuuoygx) by the operator on 2026-11-29 using the same
-- GRANT statement. Postflight is not recorded here: re-run the audit query in docs/RUN518 and expect zero
-- rows for these 27 tables.

DO $$
DECLARE
  v_table text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'gh_comment_reactions','gh_communities','gh_community_event_rsvps','gh_community_events',
    'gh_content_rewards','gh_conversations','gh_creator_profiles','gh_curator_calibration',
    'gh_earnings_reward_attempts','gh_field_reports','gh_marketplace_orders','gh_messages',
    'gh_pi_cashback_a2u_payouts','gh_reputation_intelligence','gh_story_reactions',
    'gh_system_announcement_reads','gh_system_announcements','gh_tip_ghc_settlements',
    'gh_tip_intents','gh_tip_settlements','gh_verification_requests','ghc_community_reports',
    'ghc_economy_events','ghc_payment_intents','ghc_transactions','ghc_transfer_requests',
    'ghc_withdrawal_requests'
  ] LOOP
    IF to_regclass(format('public.%I', v_table)) IS NULL THEN
      RAISE EXCEPTION 'RUN518 required table public.% is missing', v_table;
    END IF;
  END LOOP;
END;
$$;

GRANT SELECT ON TABLE
  public.gh_comment_reactions, public.gh_communities, public.gh_community_event_rsvps,
  public.gh_community_events, public.gh_content_rewards, public.gh_conversations,
  public.gh_creator_profiles, public.gh_curator_calibration, public.gh_earnings_reward_attempts,
  public.gh_field_reports, public.gh_marketplace_orders, public.gh_messages,
  public.gh_pi_cashback_a2u_payouts, public.gh_reputation_intelligence, public.gh_story_reactions,
  public.gh_system_announcement_reads, public.gh_system_announcements, public.gh_tip_ghc_settlements,
  public.gh_tip_intents, public.gh_tip_settlements, public.gh_verification_requests,
  public.ghc_community_reports, public.ghc_economy_events, public.ghc_payment_intents,
  public.ghc_transactions, public.ghc_transfer_requests, public.ghc_withdrawal_requests
TO service_role;

DO $$
DECLARE
  v_table text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'gh_comment_reactions','gh_communities','gh_community_event_rsvps','gh_community_events',
    'gh_content_rewards','gh_conversations','gh_creator_profiles','gh_curator_calibration',
    'gh_earnings_reward_attempts','gh_field_reports','gh_marketplace_orders','gh_messages',
    'gh_pi_cashback_a2u_payouts','gh_reputation_intelligence','gh_story_reactions',
    'gh_system_announcement_reads','gh_system_announcements','gh_tip_ghc_settlements',
    'gh_tip_intents','gh_tip_settlements','gh_verification_requests','ghc_community_reports',
    'ghc_economy_events','ghc_payment_intents','ghc_transactions','ghc_transfer_requests',
    'ghc_withdrawal_requests'
  ] LOOP
    IF NOT has_table_privilege('service_role', format('public.%I', v_table), 'SELECT') THEN
      RAISE EXCEPTION 'RUN518 service_role SELECT grant missing on public.%', v_table;
    END IF;
  END LOOP;
END;
$$;
