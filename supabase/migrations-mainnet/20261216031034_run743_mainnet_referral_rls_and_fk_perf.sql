-- RUN743: remove redundant referral SELECT policies and cover Mainnet foreign keys.
-- This is an additive performance/security-policy cleanup. It does not enable
-- referral settlement or change any GHC balances or attribution rows.
CREATE INDEX IF NOT EXISTS idx_gh_judgment_events_settlement_id
  ON public.gh_judgment_events (settlement_id);
CREATE INDEX IF NOT EXISTS idx_premium_curation_collection_items_post_id
  ON public.premium_curation_collection_items (post_id);

ALTER TABLE public.ghc_referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ghc_referral_attributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ghc_referral_rewards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ghc_referral_codes_no_client_write ON public.ghc_referral_codes;
DROP POLICY IF EXISTS ghc_referral_codes_select_own ON public.ghc_referral_codes;
CREATE POLICY ghc_referral_codes_select_own
  ON public.ghc_referral_codes
  FOR SELECT TO public
  USING ((SELECT auth.uid())::text = user_id);
CREATE POLICY ghc_referral_codes_deny_insert
  ON public.ghc_referral_codes
  FOR INSERT TO public
  WITH CHECK (false);
CREATE POLICY ghc_referral_codes_deny_update
  ON public.ghc_referral_codes
  FOR UPDATE TO public
  USING (false) WITH CHECK (false);
CREATE POLICY ghc_referral_codes_deny_delete
  ON public.ghc_referral_codes
  FOR DELETE TO public
  USING (false);

DROP POLICY IF EXISTS ghc_referral_attr_no_client_write ON public.ghc_referral_attributions;
DROP POLICY IF EXISTS ghc_referral_attr_select_party ON public.ghc_referral_attributions;
CREATE POLICY ghc_referral_attr_select_party
  ON public.ghc_referral_attributions
  FOR SELECT TO public
  USING (
    (SELECT auth.uid())::text = referred_user_id
    OR (SELECT auth.uid())::text = referrer_user_id
  );
CREATE POLICY ghc_referral_attr_deny_insert
  ON public.ghc_referral_attributions
  FOR INSERT TO public
  WITH CHECK (false);
CREATE POLICY ghc_referral_attr_deny_update
  ON public.ghc_referral_attributions
  FOR UPDATE TO public
  USING (false) WITH CHECK (false);
CREATE POLICY ghc_referral_attr_deny_delete
  ON public.ghc_referral_attributions
  FOR DELETE TO public
  USING (false);

DROP POLICY IF EXISTS ghc_referral_rewards_no_client_write ON public.ghc_referral_rewards;
DROP POLICY IF EXISTS ghc_referral_rewards_select_own ON public.ghc_referral_rewards;
CREATE POLICY ghc_referral_rewards_select_own
  ON public.ghc_referral_rewards
  FOR SELECT TO public
  USING ((SELECT auth.uid())::text = referrer_user_id);
CREATE POLICY ghc_referral_rewards_deny_insert
  ON public.ghc_referral_rewards
  FOR INSERT TO public
  WITH CHECK (false);
CREATE POLICY ghc_referral_rewards_deny_update
  ON public.ghc_referral_rewards
  FOR UPDATE TO public
  USING (false) WITH CHECK (false);
CREATE POLICY ghc_referral_rewards_deny_delete
  ON public.ghc_referral_rewards
  FOR DELETE TO public
  USING (false);
