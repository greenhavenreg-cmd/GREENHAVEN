-- RUN739: allow only verifiable Testnet curation reward ledger entries.
-- Referral credits now require a matching pending reward row. Curation credits
-- require the active vote, EVALUATING claim, valid metadata and remaining cap.
-- Testnet-only; no Mainnet issuance policy is changed.
CREATE OR REPLACE FUNCTION public.ghc_enforce_daily_claim_only_issuance()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_event text := upper(trim(coalesce(NEW.source_event, '')));
  v_kind text := lower(trim(coalesce(NEW.kind, '')));
  v_status text := lower(trim(coalesce(NEW.status, '')));
  v_metadata jsonb := coalesce(NEW.metadata, '{}'::jsonb);
BEGIN
  IF TG_OP = 'UPDATE' AND v_status <> 'posted' THEN
    RETURN NEW;
  END IF;

  IF coalesce(NEW.amount, 0) <= 0 THEN
    RETURN NEW;
  END IF;

  -- Wallet transfers (including orphan-complete receive legs)
  IF v_kind = 'transfer_in'
     AND v_status = 'posted'
     AND v_event IN ('WALLET_TRANSFER', 'WALLET_TRANSFER_ORPHAN_COMPLETE')
     AND NEW.reference_id IS NOT NULL
     AND NEW.counterparty_id IS NOT NULL
     AND EXISTS (
       SELECT 1
       FROM public.ghc_transactions AS debit
       WHERE debit.kind = 'transfer_out'
         AND debit.status = 'posted'
         AND debit.reference_id = NEW.reference_id
         AND debit.user_id = NEW.counterparty_id
         AND debit.counterparty_id = NEW.user_id
         AND abs(debit.amount) = NEW.amount
     ) THEN
    RETURN NEW;
  END IF;

  -- Curation redistribution credit (must match debit)
  IF v_kind = 'transfer_in'
     AND v_status = 'posted'
     AND v_event = 'CURATION_REDISTRIBUTE_V1'
     AND NEW.reference_id IS NOT NULL
     AND NEW.counterparty_id IS NOT NULL
     AND EXISTS (
       SELECT 1 FROM public.ghc_transactions d
       WHERE d.kind = 'transfer_out'
         AND d.status = 'posted'
         AND d.source_event = 'CURATION_REDISTRIBUTE_V1'
         AND d.reference_id = NEW.reference_id
         AND d.user_id = NEW.counterparty_id
         AND d.counterparty_id = NEW.user_id
         AND abs(d.amount) = NEW.amount
     ) THEN
    RETURN NEW;
  END IF;

  -- Daily Claim
  IF v_kind = 'earned'
     AND v_event = 'DAILY_CLAIM_V12'
     AND NEW.user_id <> '__PROTOCOL_RESERVE__'
     AND (
       (v_status = 'pending' AND v_metadata->>'rewardLifecycle' = 'daily_claim_48h')
       OR (v_status = 'posted' AND v_metadata->>'claimKind' = 'DAILY_CLAIM_V12')
     ) THEN
    RETURN NEW;
  END IF;

  IF v_kind = 'earned'
     AND v_status = 'posted'
     AND v_event = 'PROTOCOL_RESERVE_V12'
     AND NEW.user_id = '__PROTOCOL_RESERVE__' THEN
    RETURN NEW;
  END IF;

  -- Qualifying referral reward: require a matching pending reward row.
  IF v_kind = 'earned'
     AND v_status = 'posted'
     AND v_event = 'REFERRAL_REWARD_V1'
     AND NEW.user_id <> '__PROTOCOL_RESERVE__'
     AND v_metadata->>'rewardKind' = 'REFERRAL_REWARD_V1'
     AND NEW.reference_id IS NOT NULL
     AND EXISTS (
       SELECT 1
       FROM public.ghc_referral_rewards r
       WHERE NEW.reference_id = 'referral_reward_' || r.id::text
         AND r.referrer_user_id = NEW.user_id
         AND r.reward_ghc = NEW.amount
         AND r.status = 'pending'
         AND r.membership_reference_id = v_metadata->>'membershipReferenceId'
         AND r.referred_user_id = v_metadata->>'referredUserId'
         AND r.charged_ghc = NULLIF(v_metadata->>'chargedGhc', '')::numeric
     ) THEN
    RETURN NEW;
  END IF;

  -- Curation reward: require the reward function's in-progress claim, an active
  -- upvote on a live post, valid server metadata and remaining shared daily cap.
  IF v_kind = 'earned'
     AND v_status = 'posted'
     AND v_event = 'CURATION_REWARD'
     AND NEW.user_id <> '__PROTOCOL_RESERVE__'
     AND NEW.reference_id = 'curation:' || NEW.user_id || ':' || coalesce(v_metadata->>'postId', '')
     AND NULLIF(v_metadata->>'percentage', '')::numeric BETWEEN 0 AND 100
     AND NULLIF(v_metadata->>'balanceBasis', '')::numeric > 0
     AND NULLIF(v_metadata->>'reputationLevel', '')::integer BETWEEN 1 AND 15
     AND NULLIF(v_metadata->>'calculatedAmount', '')::numeric >= NEW.amount
     AND NULLIF(v_metadata->>'dailyCap', '')::numeric >= NEW.amount
     AND v_metadata->>'localDay' = (now() AT TIME ZONE 'Africa/Lagos')::date::text
     AND EXISTS (
       SELECT 1 FROM public.ghc_curation_reward_claims c
       WHERE c.user_id = NEW.user_id
         AND c.post_id = v_metadata->>'postId'
         AND c.percentage = NULLIF(v_metadata->>'percentage', '')::numeric
         AND c.status = 'ineligible'
         AND c.reason = 'EVALUATING'
     )
     AND EXISTS (
       SELECT 1 FROM public.gh_posts p
       WHERE p.id = v_metadata->>'postId'
         AND p.deleted_at IS NULL
         AND p.author_id <> NEW.user_id
     )
     AND EXISTS (
       SELECT 1 FROM public.gh_post_curations pc
       WHERE pc.post_id = v_metadata->>'postId'
         AND pc.user_id = NEW.user_id
         AND pc.choice = 'upvote'
     )
     AND coalesce((
       SELECT sum(t.amount)
       FROM public.ghc_transactions t
       WHERE t.user_id = NEW.user_id
         AND t.kind = 'earned'
         AND t.status = 'posted'
         AND t.created_at >= ((now() AT TIME ZONE 'Africa/Lagos')::date::timestamp AT TIME ZONE 'Africa/Lagos')
         AND t.created_at < (((now() AT TIME ZONE 'Africa/Lagos')::date + 1)::timestamp AT TIME ZONE 'Africa/Lagos')
     ), 0) + NEW.amount <= coalesce((
       SELECT l.max_daily_earn FROM public.ghc_economy_limits l WHERE l.id = 1
     ), 500)
  THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'GHC_ISSUANCE_BLOCKED: kind=% event=% status=% (only Daily Claim + validated curation/referral + verified redistribution allowed)',
    v_kind, v_event, v_status
    USING ERRCODE = 'check_violation';
END;
$function$;


COMMENT ON FUNCTION public.ghc_enforce_daily_claim_only_issuance() IS
  'RUN739: fail-closed GHC issuance guard. Allows Daily Claim V12, matched pending referral settlement, validated curation reward claims and matched redistribution receive legs only.';
