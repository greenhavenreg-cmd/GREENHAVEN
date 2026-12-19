-- RUN740: Mainnet-only curation voting, reputation intelligence and GHPV foundation.
-- Restores only the reviewed curation dependencies missing from Mainnet:
-- reputation intelligence/preflight/activity, GHPV calibration/active weights,
-- atomic curation writes, settlement audit and soft-delete cleanup.
-- Mainnet GHC curation rewards remain explicitly held; no earned GHC rows are created.
-- Pi transfers, withdrawals, referral settlement and curation redistribution are unchanged.
-- Reviewed curation source contract: supabase/migrations/20261022010061_ghpv_judgment_infrastructure.sql
-- =============================================================================
-- 20261022010061_ghpv_judgment_infrastructure.sql
-- GHPV-1: Judgment infrastructure (NO GHC mutation, NO vote-minting).
-- Extends curation/reputation foundations without changing financial RPCs.
-- SECURITY DEFINER RPCs granted to service_role only.
-- =============================================================================

-- Content-level quality state (server-maintained snapshot)
CREATE TABLE IF NOT EXISTS public.gh_content_quality_state (
  content_id        text PRIMARY KEY,
  content_kind      text NOT NULL DEFAULT 'post'
                    CHECK (content_kind IN ('post', 'comment', 'other')),
  judgment_mode     text NOT NULL DEFAULT 'useful'
                    CHECK (judgment_mode IN (
                      'factual', 'useful', 'creative', 'opinion', 'harm'
                    )),
  quality_score     numeric(8, 4) NOT NULL DEFAULT 0,
  confidence        numeric(8, 4) NOT NULL DEFAULT 0
                    CHECK (confidence >= 0 AND confidence <= 100),
  upvote_weight     numeric(18, 6) NOT NULL DEFAULT 0,
  downvote_weight   numeric(18, 6) NOT NULL DEFAULT 0,
  independent_voters integer NOT NULL DEFAULT 0 CHECK (independent_voters >= 0),
  settlement_status text NOT NULL DEFAULT 'open'
                    CHECK (settlement_status IN (
                      'open', 'pending', 'settled', 'quarantined'
                    )),
  settled_at        timestamptz,
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gh_cqs_content_nonempty CHECK (length(trim(content_id)) > 0)
);

ALTER TABLE public.gh_content_quality_state ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gh_cqs_no_client ON public.gh_content_quality_state;
CREATE POLICY gh_cqs_no_client ON public.gh_content_quality_state
  FOR ALL USING (false) WITH CHECK (false);

-- Curator calibration (JCS foundation)
CREATE TABLE IF NOT EXISTS public.gh_curator_calibration (
  user_id           text PRIMARY KEY,
  jcs               numeric(8, 4) NOT NULL DEFAULT 50
                    CHECK (jcs >= 0 AND jcs <= 100),
  correct_count     integer NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  incorrect_count   integer NOT NULL DEFAULT 0 CHECK (incorrect_count >= 0),
  unresolved_count  integer NOT NULL DEFAULT 0 CHECK (unresolved_count >= 0),
  integrity_score   numeric(8, 4) NOT NULL DEFAULT 70
                    CHECK (integrity_score >= 0 AND integrity_score <= 100),
  curation_power    numeric(12, 6) NOT NULL DEFAULT 1
                    CHECK (curation_power >= 0),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gh_cal_user_nonempty CHECK (length(trim(user_id)) > 0)
);

ALTER TABLE public.gh_curator_calibration ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gh_cal_no_client ON public.gh_curator_calibration;
CREATE POLICY gh_cal_no_client ON public.gh_curator_calibration
  FOR ALL USING (false) WITH CHECK (false);

-- Judgment settlement records (idempotent epochs)
CREATE TABLE IF NOT EXISTS public.gh_judgment_settlements (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id        text NOT NULL,
  settlement_epoch  text NOT NULL,
  confidence        numeric(8, 4) NOT NULL DEFAULT 0
                    CHECK (confidence >= 0 AND confidence <= 100),
  consensus_choice  text
                    CHECK (consensus_choice IS NULL OR consensus_choice IN (
                      'upvote', 'downvote', 'neutral', 'unresolved'
                    )),
  quality_delta     numeric(8, 4) NOT NULL DEFAULT 0,
  metadata          jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gh_js_content_nonempty CHECK (length(trim(content_id)) > 0),
  CONSTRAINT gh_js_epoch_nonempty CHECK (length(trim(settlement_epoch)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_gh_judgment_settlement_epoch
  ON public.gh_judgment_settlements (content_id, settlement_epoch);

ALTER TABLE public.gh_judgment_settlements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gh_js_no_client ON public.gh_judgment_settlements;
CREATE POLICY gh_js_no_client ON public.gh_judgment_settlements
  FOR ALL USING (false) WITH CHECK (false);

-- Per-reviewer outcome on a settlement (calibration input; no GHC)
CREATE TABLE IF NOT EXISTS public.gh_judgment_events (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  settlement_id     uuid NOT NULL REFERENCES public.gh_judgment_settlements(id),
  reviewer_id       text NOT NULL,
  choice            text NOT NULL
                    CHECK (choice IN ('upvote', 'downvote', 'neutral')),
  alignment         text NOT NULL DEFAULT 'unresolved'
                    CHECK (alignment IN (
                      'aligned', 'misaligned', 'neutral', 'unresolved', 'protected'
                    )),
  jcs_delta         numeric(8, 4) NOT NULL DEFAULT 0,
  idempotency_key   text NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gh_je_reviewer_nonempty CHECK (length(trim(reviewer_id)) > 0),
  CONSTRAINT gh_je_idem_nonempty CHECK (length(trim(idempotency_key)) > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_gh_judgment_event_idem
  ON public.gh_judgment_events (idempotency_key);

ALTER TABLE public.gh_judgment_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gh_je_no_client ON public.gh_judgment_events;
CREATE POLICY gh_je_no_client ON public.gh_judgment_events
  FOR ALL USING (false) WITH CHECK (false);

COMMENT ON TABLE public.gh_content_quality_state IS
  'GHPV-1 server quality snapshot; not a balance; clients cannot write.';
COMMENT ON TABLE public.gh_curator_calibration IS
  'GHPV-1 JCS/CP foundation; vote weight never from GHC balance.';
COMMENT ON TABLE public.gh_judgment_settlements IS
  'GHPV-1 consensus settlement epochs; no GHC minting.';
COMMENT ON TABLE public.gh_judgment_events IS
  'GHPV-1 per-reviewer calibration outcomes; no GHC.';


-- Reviewed curation source contract: supabase/migrations/20261022010062_ghpv_curation_weight_and_settle.sql
-- GHPV-1A/1B: record weighted curation into quality state; settle judgment (no GHC).
-- Depends on 20261022010061_ghpv_judgment_infrastructure.sql

-- Allow unresolved-style statuses on quality state
ALTER TABLE public.gh_content_quality_state
  DROP CONSTRAINT IF EXISTS gh_content_quality_state_settlement_status_check;

ALTER TABLE public.gh_content_quality_state
  ADD CONSTRAINT gh_content_quality_state_settlement_status_check
  CHECK (settlement_status IN (
    'open', 'eligible', 'settling', 'settled', 'unresolved', 'quarantined', 'pending'
  ));

/**
 * After a durable vote: adjust open quality weights. Does NOT settle, does NOT mint GHC.
 */
CREATE OR REPLACE FUNCTION public.gh_ghpv_record_curation_weight(
  p_content_id text,
  p_reviewer_id text,
  p_choice text,
  p_weight numeric,
  p_judgment_mode text DEFAULT 'useful'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_choice text := lower(trim(coalesce(p_choice, '')));
  v_w numeric := greatest(0, coalesce(p_weight, 0));
  v_mode text := lower(trim(coalesce(p_judgment_mode, 'useful')));
BEGIN
  IF p_content_id IS NULL OR length(trim(p_content_id)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'CONTENT_REQUIRED');
  END IF;
  IF p_reviewer_id IS NULL OR length(trim(p_reviewer_id)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'ACTOR_REQUIRED');
  END IF;
  IF v_choice NOT IN ('upvote', 'downvote', 'neutral') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_CHOICE');
  END IF;
  IF v_mode NOT IN ('factual', 'useful', 'creative', 'opinion', 'harm') THEN
    v_mode := 'useful';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('gh_ghpv_q:' || trim(p_content_id)));

  INSERT INTO public.gh_content_quality_state AS q (
    content_id, content_kind, judgment_mode, quality_score, confidence,
    upvote_weight, downvote_weight, independent_voters, settlement_status, updated_at
  ) VALUES (
    trim(p_content_id), 'post', v_mode, 0, 0,
    CASE WHEN v_choice = 'upvote' THEN v_w ELSE 0 END,
    CASE WHEN v_choice = 'downvote' THEN v_w ELSE 0 END,
    CASE WHEN v_choice IN ('upvote', 'downvote') THEN 1 ELSE 0 END,
    'open', now()
  )
  ON CONFLICT (content_id) DO UPDATE SET
    judgment_mode = EXCLUDED.judgment_mode,
    upvote_weight = CASE
      WHEN v_choice = 'upvote' THEN public.gh_content_quality_state.upvote_weight + v_w
      WHEN v_choice = 'neutral' THEN public.gh_content_quality_state.upvote_weight
      ELSE public.gh_content_quality_state.upvote_weight
    END,
    downvote_weight = CASE
      WHEN v_choice = 'downvote' THEN public.gh_content_quality_state.downvote_weight + v_w
      WHEN v_choice = 'neutral' THEN public.gh_content_quality_state.downvote_weight
      ELSE public.gh_content_quality_state.downvote_weight
    END,
    independent_voters = public.gh_content_quality_state.independent_voters
      + CASE WHEN v_choice IN ('upvote', 'downvote') THEN 1 ELSE 0 END,
    settlement_status = CASE
      WHEN public.gh_content_quality_state.settlement_status IN ('settled') THEN 'settled'
      ELSE 'open'
    END,
    updated_at = now();

  RETURN jsonb_build_object(
    'ok', true,
    'contentId', trim(p_content_id),
    'choice', v_choice,
    'weight', v_w,
    'settled', false,
    'ghcMutated', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gh_ghpv_record_curation_weight(text, text, text, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gh_ghpv_record_curation_weight(text, text, text, numeric, text) TO service_role;

/**
 * Idempotent settlement insert. Application computes outcome; RPC persists.
 * p_payload: jsonb from server settlement engine.
 */
CREATE OR REPLACE FUNCTION public.gh_ghpv_persist_settlement(
  p_content_id text,
  p_settlement_epoch text,
  p_status text,
  p_consensus text,
  p_confidence numeric,
  p_quality_delta numeric,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_existing uuid;
BEGIN
  IF p_content_id IS NULL OR length(trim(p_content_id)) = 0
     OR p_settlement_epoch IS NULL OR length(trim(p_settlement_epoch)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_INPUT');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('gh_ghpv_settle:' || trim(p_content_id)));

  SELECT id INTO v_existing
  FROM public.gh_judgment_settlements
  WHERE content_id = trim(p_content_id) AND settlement_epoch = trim(p_settlement_epoch);

  IF v_existing IS NOT NULL THEN
    RETURN jsonb_build_object('ok', true, 'idempotent', true, 'settlementId', v_existing, 'ghcMutated', false);
  END IF;

  INSERT INTO public.gh_judgment_settlements (
    content_id, settlement_epoch, confidence, consensus_choice, quality_delta, metadata
  ) VALUES (
    trim(p_content_id),
    trim(p_settlement_epoch),
    greatest(0, least(100, coalesce(p_confidence, 0))),
    nullif(trim(coalesce(p_consensus, '')), ''),
    coalesce(p_quality_delta, 0),
    coalesce(p_metadata, '{}'::jsonb)
  )
  RETURNING id INTO v_id;

  UPDATE public.gh_content_quality_state
  SET
    settlement_status = CASE
      WHEN lower(trim(p_status)) = 'settled' THEN 'settled'
      WHEN lower(trim(p_status)) = 'unresolved' THEN 'unresolved'
      ELSE 'open'
    END,
    confidence = greatest(0, least(100, coalesce(p_confidence, 0))),
    quality_score = quality_score + coalesce(p_quality_delta, 0),
    settled_at = CASE WHEN lower(trim(p_status)) = 'settled' THEN now() ELSE settled_at END,
    updated_at = now()
  WHERE content_id = trim(p_content_id);

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'settlementId', v_id,
    'ghcMutated', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gh_ghpv_persist_settlement(text, text, text, text, numeric, numeric, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gh_ghpv_persist_settlement(text, text, text, text, numeric, numeric, jsonb) TO service_role;

COMMENT ON FUNCTION public.gh_ghpv_record_curation_weight IS
  'GHPV-1A weighted vote into quality state; no settlement; no GHC.';
COMMENT ON FUNCTION public.gh_ghpv_persist_settlement IS
  'GHPV-1B idempotent settlement persist; no GHC.';


-- Reviewed curation source contract: supabase/migrations/20261022010066_ghpv_curator_calibration_apply.sql
-- GHPV-3: persist curator calibration updates (no GHC).
-- Depends on 20261022010061_ghpv_judgment_infrastructure.sql, which creates
-- public.gh_curator_calibration.

CREATE TABLE IF NOT EXISTS public.gh_ghpv_calibration_applies (
  idempotency_key text PRIMARY KEY,
  user_id         text NOT NULL,
  applied_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gh_cal_apply_user_nonempty CHECK (length(trim(user_id)) > 0)
);

ALTER TABLE public.gh_ghpv_calibration_applies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gh_cal_apply_no_client ON public.gh_ghpv_calibration_applies;
CREATE POLICY gh_cal_apply_no_client ON public.gh_ghpv_calibration_applies
  FOR ALL USING (false) WITH CHECK (false);

CREATE OR REPLACE FUNCTION public.gh_ghpv_apply_calibration(
  p_user_id text,
  p_jcs numeric,
  p_integrity numeric,
  p_correct integer,
  p_incorrect integer,
  p_unresolved integer,
  p_curation_power numeric,
  p_idempotency_key text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_key text := nullif(trim(coalesce(p_idempotency_key, '')), '');
BEGIN
  IF p_user_id IS NULL OR length(trim(p_user_id)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'ACTOR_REQUIRED');
  END IF;
  IF v_key IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'IDEMPOTENCY_REQUIRED');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('gh_ghpv_cal:' || trim(p_user_id)));

  IF EXISTS (
    SELECT 1 FROM public.gh_ghpv_calibration_applies WHERE idempotency_key = v_key
  ) THEN
    RETURN jsonb_build_object('ok', true, 'idempotent', true, 'ghcMutated', false);
  END IF;

  INSERT INTO public.gh_curator_calibration (
    user_id, jcs, integrity_score, correct_count, incorrect_count,
    unresolved_count, curation_power, updated_at
  ) VALUES (
    trim(p_user_id),
    greatest(0, least(100, coalesce(p_jcs, 50))),
    greatest(0, least(100, coalesce(p_integrity, 70))),
    greatest(0, coalesce(p_correct, 0)),
    greatest(0, coalesce(p_incorrect, 0)),
    greatest(0, coalesce(p_unresolved, 0)),
    greatest(0, coalesce(p_curation_power, 1)),
    now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    jcs = EXCLUDED.jcs,
    integrity_score = EXCLUDED.integrity_score,
    correct_count = EXCLUDED.correct_count,
    incorrect_count = EXCLUDED.incorrect_count,
    unresolved_count = EXCLUDED.unresolved_count,
    curation_power = EXCLUDED.curation_power,
    updated_at = now();

  INSERT INTO public.gh_ghpv_calibration_applies (idempotency_key, user_id)
  VALUES (v_key, trim(p_user_id));

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'userId', trim(p_user_id),
    'jcs', greatest(0, least(100, coalesce(p_jcs, 50))),
    'ghcMutated', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gh_ghpv_apply_calibration(
  text, numeric, numeric, integer, integer, integer, numeric, text
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gh_ghpv_apply_calibration(
  text, numeric, numeric, integer, integer, integer, numeric, text
) TO service_role;

COMMENT ON FUNCTION public.gh_ghpv_apply_calibration IS
  'GHPV-3 curator calibration persist; no GHC mutation.';


-- Reviewed curation source contract: supabase/migrations/20261022010067_ghpv_active_weight_set_semantics.sql
-- =============================================================================
-- 20261022010067_ghpv_active_weight_set_semantics.sql
-- GHPV-1A fix: active per-reviewer weight (set/replace), not cumulative API adds.
-- Does NOT mint GHC. Does NOT settle judgments. Does NOT change gh_post_curations.
-- Depends on canonical repository foundations:
--   20261022010036_gh_social_core.sql (gh_posts)
--   20261022010045_gh_post_curation.sql (gh_post_curations)
--   20261022010061_ghpv_judgment_infrastructure.sql (gh_content_quality_state)
--   20261022010062_ghpv_curation_weight_and_settle.sql (RPC contract being replaced)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.gh_ghpv_active_weights (
  content_id     text NOT NULL,
  reviewer_id    text NOT NULL,
  choice         text NOT NULL CHECK (choice IN ('upvote', 'downvote')),
  weight         numeric(18, 6) NOT NULL CHECK (weight >= 0),
  curation_power numeric(12, 6) NOT NULL DEFAULT 0 CHECK (curation_power >= 0),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (content_id, reviewer_id),
  CONSTRAINT gh_ghpv_aw_content_nonempty CHECK (length(trim(content_id)) > 0),
  CONSTRAINT gh_ghpv_aw_reviewer_nonempty CHECK (length(trim(reviewer_id)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_gh_ghpv_active_weights_content
  ON public.gh_ghpv_active_weights (content_id);

ALTER TABLE public.gh_ghpv_active_weights ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gh_ghpv_aw_no_client ON public.gh_ghpv_active_weights;
CREATE POLICY gh_ghpv_aw_no_client ON public.gh_ghpv_active_weights
  FOR ALL USING (false) WITH CHECK (false);

COMMENT ON TABLE public.gh_ghpv_active_weights IS
  'GHPV-1A: one active weighted contribution per (content, reviewer). Not a ledger.';

/**
 * Recompute aggregate quality weights from active reviewer rows.
 */
CREATE OR REPLACE FUNCTION public.gh_ghpv_recompute_quality_aggregates(
  p_content_id text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_up numeric(18, 6);
  v_down numeric(18, 6);
  v_n integer;
BEGIN
  SELECT
    coalesce(sum(CASE WHEN choice = 'upvote' THEN weight ELSE 0 END), 0),
    coalesce(sum(CASE WHEN choice = 'downvote' THEN weight ELSE 0 END), 0),
    count(*)::integer
  INTO v_up, v_down, v_n
  FROM public.gh_ghpv_active_weights
  WHERE content_id = trim(p_content_id);

  INSERT INTO public.gh_content_quality_state AS q (
    content_id, content_kind, judgment_mode, quality_score, confidence,
    upvote_weight, downvote_weight, independent_voters, settlement_status, updated_at
  ) VALUES (
    trim(p_content_id), 'post', 'useful', 0, 0,
    v_up, v_down, v_n, 'open', now()
  )
  ON CONFLICT (content_id) DO UPDATE SET
    upvote_weight = EXCLUDED.upvote_weight,
    downvote_weight = EXCLUDED.downvote_weight,
    independent_voters = EXCLUDED.independent_voters,
    settlement_status = CASE
      WHEN q.settlement_status IN ('settled', 'quarantined') THEN q.settlement_status
      ELSE 'open'
    END,
    updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.gh_ghpv_recompute_quality_aggregates(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gh_ghpv_recompute_quality_aggregates(text) TO service_role;

/**
 * SET semantics (not ADD): establishes the reviewer's CURRENT contribution only.
 * neutral → delete active row; recompute aggregates from remaining rows.
 * Idempotent for identical (choice, weight).
 */
CREATE OR REPLACE FUNCTION public.gh_ghpv_record_curation_weight(
  p_content_id text,
  p_reviewer_id text,
  p_choice text,
  p_weight numeric,
  p_judgment_mode text DEFAULT 'useful'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_choice text := lower(trim(coalesce(p_choice, '')));
  v_w numeric := greatest(0, coalesce(p_weight, 0));
  v_mode text := lower(trim(coalesce(p_judgment_mode, 'useful')));
  v_prev_choice text;
  v_prev_weight numeric;
  v_up numeric;
  v_down numeric;
  v_n integer;
BEGIN
  IF p_content_id IS NULL OR length(trim(p_content_id)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'CONTENT_REQUIRED');
  END IF;
  IF p_reviewer_id IS NULL OR length(trim(p_reviewer_id)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'ACTOR_REQUIRED');
  END IF;
  IF v_choice NOT IN ('upvote', 'downvote', 'neutral') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_CHOICE');
  END IF;
  IF v_mode NOT IN ('factual', 'useful', 'creative', 'opinion', 'harm') THEN
    v_mode := 'useful';
  END IF;

  -- Serialize per (content, reviewer) — matches curation lock grain
  PERFORM pg_advisory_xact_lock(
    hashtext('gh_ghpv_aw:' || trim(p_content_id) || ':' || trim(p_reviewer_id))
  );

  SELECT choice, weight INTO v_prev_choice, v_prev_weight
  FROM public.gh_ghpv_active_weights
  WHERE content_id = trim(p_content_id) AND reviewer_id = trim(p_reviewer_id);

  IF v_choice = 'neutral' THEN
    DELETE FROM public.gh_ghpv_active_weights
    WHERE content_id = trim(p_content_id) AND reviewer_id = trim(p_reviewer_id);
  ELSE
    INSERT INTO public.gh_ghpv_active_weights (
      content_id, reviewer_id, choice, weight, curation_power, updated_at
    ) VALUES (
      trim(p_content_id), trim(p_reviewer_id), v_choice, v_w, v_w, now()
    )
    ON CONFLICT (content_id, reviewer_id) DO UPDATE SET
      choice = EXCLUDED.choice,
      weight = EXCLUDED.weight,
      curation_power = EXCLUDED.curation_power,
      updated_at = now();
  END IF;

  -- Ensure quality state row exists with judgment_mode
  INSERT INTO public.gh_content_quality_state AS q (
    content_id, content_kind, judgment_mode, quality_score, confidence,
    upvote_weight, downvote_weight, independent_voters, settlement_status, updated_at
  ) VALUES (
    trim(p_content_id), 'post', v_mode, 0, 0, 0, 0, 0, 'open', now()
  )
  ON CONFLICT (content_id) DO UPDATE SET
    judgment_mode = COALESCE(NULLIF(v_mode, ''), q.judgment_mode),
    updated_at = now();

  PERFORM public.gh_ghpv_recompute_quality_aggregates(trim(p_content_id));

  SELECT upvote_weight, downvote_weight, independent_voters
  INTO v_up, v_down, v_n
  FROM public.gh_content_quality_state
  WHERE content_id = trim(p_content_id);

  RETURN jsonb_build_object(
    'ok', true,
    'contentId', trim(p_content_id),
    'reviewerId', trim(p_reviewer_id),
    'choice', v_choice,
    'weight', CASE WHEN v_choice = 'neutral' THEN 0 ELSE v_w END,
    'previousChoice', v_prev_choice,
    'previousWeight', v_prev_weight,
    'upvoteWeight', coalesce(v_up, 0),
    'downvoteWeight', coalesce(v_down, 0),
    'independentVoters', coalesce(v_n, 0),
    'settled', false,
    'ghcMutated', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gh_ghpv_record_curation_weight(text, text, text, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gh_ghpv_record_curation_weight(text, text, text, numeric, text) TO service_role;

COMMENT ON FUNCTION public.gh_ghpv_record_curation_weight(text, text, text, numeric, text) IS
  'GHPV-1A SET active weight per reviewer; recompute aggregates; no settlement; no GHC.';


-- Reviewed curation source contract: supabase/migrations/20261022010068_ghpv_settlement_engine.sql
-- =============================================================================
-- 20261022010068_ghpv_settlement_engine.sql
-- GHPV-1B: authoritative settlement snapshot + idempotent commit.
--
-- Purpose:
--   Derive settlement inputs only from server tables (posts, curations, active weights).
--   Persist one settlement per (content_id, settlement_epoch).
--   Record judgment events and optional calibration updates in the same transaction.
--
-- Dependencies:
--   20261022010061_ghpv_judgment_infrastructure.sql
--   20261022010062_ghpv_curation_weight_and_settle.sql
--   20261022010066_ghpv_curator_calibration_apply.sql
--   20261022010067_ghpv_active_weight_set_semantics.sql
--
-- Objects:
--   gh_ghpv_settlement_snapshot(text)
--   gh_ghpv_commit_settlement(text, text, text, text, numeric, numeric, jsonb)
--
-- Security:
--   SECURITY DEFINER, search_path = public
--   REVOKE PUBLIC; GRANT EXECUTE TO service_role only
--   Client roles cannot call these RPCs or write GHPV tables (RLS deny-all remains)
--
-- Idempotency:
--   Unique (content_id, settlement_epoch) + advisory lock.
--   Repeat commit returns existing settlement and does not re-apply calibration.
--
-- Concurrency:
--   pg_advisory_xact_lock on content settlement key.
--   Snapshot is the active-weight rows that still match gh_post_curations.
--
-- Rollback:
--   Forward-only. Do not drop historical settlements in production.
--   Safe to re-run CREATE OR REPLACE / IF NOT EXISTS objects.
--
-- GHC / economy:
--   NONE. No ghc_* tables or RPCs are referenced.
--
-- Deployment:
--   Apply only after the canonical in-repository dependencies above and the
--   social foundations 20261022010036 / 20261022010045. This remains REVIEW_REQUIRED
--   until the full GHPV runtime contract and clean-database rehearsal pass.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.gh_ghpv_settlement_snapshot(
  p_content_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_author text;
  v_mode text;
  v_status text;
  v_votes jsonb;
BEGIN
  IF p_content_id IS NULL OR length(trim(p_content_id)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'CONTENT_REQUIRED');
  END IF;

  SELECT author_id INTO v_author
  FROM public.gh_posts
  WHERE id = trim(p_content_id) AND deleted_at IS NULL;

  IF v_author IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  END IF;

  SELECT judgment_mode, settlement_status
  INTO v_mode, v_status
  FROM public.gh_content_quality_state
  WHERE content_id = trim(p_content_id);

  -- Only votes that exist in BOTH active weights and current curation row.
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'reviewerId', w.reviewer_id,
    'choice', w.choice,
    'weight', w.weight
  ) ORDER BY w.reviewer_id), '[]'::jsonb)
  INTO v_votes
  FROM public.gh_ghpv_active_weights w
  JOIN public.gh_post_curations c
    ON c.post_id = w.content_id
   AND c.user_id = w.reviewer_id
   AND c.choice = w.choice
  WHERE w.content_id = trim(p_content_id);

  RETURN jsonb_build_object(
    'ok', true,
    'contentId', trim(p_content_id),
    'authorId', v_author,
    'judgmentMode', coalesce(v_mode, 'useful'),
    'settlementStatus', coalesce(v_status, 'open'),
    'votes', v_votes,
    'ghcMutated', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gh_ghpv_settlement_snapshot(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gh_ghpv_settlement_snapshot(text) TO service_role;

/**
 * Commit one epoch. p_effects is server-computed only.
 * Shape: [{reviewerId, choice, alignment, jcsDelta, nextJcs, nextIntegrity,
 *          correctCount, incorrectCount, unresolvedCount, curationPower}]
 */
CREATE OR REPLACE FUNCTION public.gh_ghpv_commit_settlement(
  p_content_id text,
  p_settlement_epoch text,
  p_status text,
  p_consensus text,
  p_confidence numeric,
  p_quality_delta numeric,
  p_effects jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_existing uuid;
  v_effect jsonb;
  v_key text;
  v_status text := lower(trim(coalesce(p_status, 'unresolved')));
BEGIN
  IF p_content_id IS NULL OR length(trim(p_content_id)) = 0
     OR p_settlement_epoch IS NULL OR length(trim(p_settlement_epoch)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_INPUT');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.gh_posts
    WHERE id = trim(p_content_id) AND deleted_at IS NULL
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('gh_ghpv_settle:' || trim(p_content_id)));

  SELECT id INTO v_existing
  FROM public.gh_judgment_settlements
  WHERE content_id = trim(p_content_id)
    AND settlement_epoch = trim(p_settlement_epoch);

  IF v_existing IS NOT NULL THEN
    RETURN jsonb_build_object(
      'ok', true,
      'idempotent', true,
      'settlementId', v_existing,
      'ghcMutated', false
    );
  END IF;

  INSERT INTO public.gh_judgment_settlements (
    content_id, settlement_epoch, confidence, consensus_choice, quality_delta, metadata
  ) VALUES (
    trim(p_content_id),
    trim(p_settlement_epoch),
    greatest(0, least(100, coalesce(p_confidence, 0))),
    nullif(trim(coalesce(p_consensus, '')), ''),
    coalesce(p_quality_delta, 0),
    jsonb_build_object(
      'status', v_status,
      'engine', 'ghpv-1b',
      'antiWhaleShare', 0.12
    )
  )
  RETURNING id INTO v_id;

  IF jsonb_typeof(p_effects) = 'array' THEN
    FOR v_effect IN SELECT * FROM jsonb_array_elements(p_effects)
    LOOP
      v_key := 'judgment:' || trim(p_content_id) || ':' || trim(p_settlement_epoch)
        || ':' || coalesce(v_effect->>'reviewerId', '');
      INSERT INTO public.gh_judgment_events (
        settlement_id, reviewer_id, choice, alignment, jcs_delta, idempotency_key
      ) VALUES (
        v_id,
        coalesce(v_effect->>'reviewerId', ''),
        CASE
          WHEN coalesce(v_effect->>'choice', 'neutral') IN ('upvote', 'downvote', 'neutral')
          THEN coalesce(v_effect->>'choice', 'neutral')
          ELSE 'neutral'
        END,
        CASE
          WHEN coalesce(v_effect->>'alignment', 'unresolved') IN (
            'aligned', 'misaligned', 'neutral', 'unresolved', 'protected'
          ) THEN coalesce(v_effect->>'alignment', 'unresolved')
          ELSE 'unresolved'
        END,
        coalesce((v_effect->>'jcsDelta')::numeric, 0),
        v_key
      )
      ON CONFLICT (idempotency_key) DO NOTHING;

      IF coalesce(v_effect->>'reviewerId', '') <> ''
         AND v_effect ? 'nextJcs' THEN
        INSERT INTO public.gh_curator_calibration (
          user_id, jcs, integrity_score, correct_count, incorrect_count,
          unresolved_count, curation_power, updated_at
        ) VALUES (
          v_effect->>'reviewerId',
          greatest(0, least(100, coalesce((v_effect->>'nextJcs')::numeric, 50))),
          greatest(0, least(100, coalesce((v_effect->>'nextIntegrity')::numeric, 70))),
          greatest(0, coalesce((v_effect->>'correctCount')::integer, 0)),
          greatest(0, coalesce((v_effect->>'incorrectCount')::integer, 0)),
          greatest(0, coalesce((v_effect->>'unresolvedCount')::integer, 0)),
          greatest(0, coalesce((v_effect->>'curationPower')::numeric, 1)),
          now()
        )
        ON CONFLICT (user_id) DO UPDATE SET
          jcs = EXCLUDED.jcs,
          integrity_score = EXCLUDED.integrity_score,
          correct_count = EXCLUDED.correct_count,
          incorrect_count = EXCLUDED.incorrect_count,
          unresolved_count = EXCLUDED.unresolved_count,
          curation_power = EXCLUDED.curation_power,
          updated_at = now();
      END IF;
    END LOOP;
  END IF;

  UPDATE public.gh_content_quality_state
  SET
    settlement_status = CASE
      WHEN v_status = 'settled' THEN 'settled'
      WHEN v_status = 'unresolved' THEN 'unresolved'
      ELSE 'open'
    END,
    confidence = greatest(0, least(100, coalesce(p_confidence, 0))),
    quality_score = quality_score + coalesce(p_quality_delta, 0),
    settled_at = CASE WHEN v_status = 'settled' THEN now() ELSE settled_at END,
    updated_at = now()
  WHERE content_id = trim(p_content_id);

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'settlementId', v_id,
    'status', v_status,
    'ghcMutated', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gh_ghpv_commit_settlement(
  text, text, text, text, numeric, numeric, jsonb
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gh_ghpv_commit_settlement(
  text, text, text, text, numeric, numeric, jsonb
) TO service_role;

COMMENT ON FUNCTION public.gh_ghpv_settlement_snapshot(text) IS
  'GHPV-1B authoritative vote snapshot. Joins active weights to current curations. No GHC.';
COMMENT ON FUNCTION public.gh_ghpv_commit_settlement(text, text, text, text, numeric, numeric, jsonb) IS
  'GHPV-1B idempotent epoch commit + judgment events + calibration. No GHC.';


-- Reviewed curation source contract: supabase/migrations/20261022010070_ghpv_calibration_bounds.sql
-- =============================================================================
-- 20261022010070_ghpv_calibration_bounds.sql
-- GHPV-1B: database-enforced calibration bounds on settlement commit.
--
-- Purpose:
--   Do not trust application-computed nextJcs / jcsDelta blindly.
--   Clamp JCS to 0–100, integrity to 0–100, and per-event JCS delta to ±2.5.
--   Unresolved/protected alignments persist delta 0.
--
-- Dependencies:
--   20261022010068_ghpv_settlement_engine.sql
--
-- Objects modified:
--   gh_ghpv_commit_settlement (CREATE OR REPLACE)
--
-- Security:
--   SECURITY DEFINER, search_path = public
--   REVOKE PUBLIC; GRANT service_role only
--   Existing RLS deny-all on GHPV tables is unchanged
--
-- Idempotency:
--   Unchanged. Existing (content_id, settlement_epoch) returns without re-apply.
--
-- Rollback:
--   Forward-only. Re-applying this file is safe (CREATE OR REPLACE).
--
-- GHC impact:
--   NONE.
--
-- Deployment:
--   Apply after 20261017 on Testnet only. Not executed by this repository change.
--
-- Quality lifecycle (existing settlement_status values):
--   open        = judgment still collecting
--   pending     = reserved; not auto-set by this migration
--   settled     = validated consensus recorded
--   unresolved  = epoch closed without a forced truth
--   quarantined = operator hold; commit does not clear it
-- =============================================================================

CREATE OR REPLACE FUNCTION public.gh_ghpv_commit_settlement(
  p_content_id text,
  p_settlement_epoch text,
  p_status text,
  p_consensus text,
  p_confidence numeric,
  p_quality_delta numeric,
  p_effects jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_existing uuid;
  v_effect jsonb;
  v_key text;
  v_status text := lower(trim(coalesce(p_status, 'unresolved')));
  v_align text;
  v_delta numeric;
  v_jcs numeric;
  v_integrity numeric;
BEGIN
  IF p_content_id IS NULL OR length(trim(p_content_id)) = 0
     OR p_settlement_epoch IS NULL OR length(trim(p_settlement_epoch)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_INPUT');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.gh_posts
    WHERE id = trim(p_content_id) AND deleted_at IS NULL
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('gh_ghpv_settle:' || trim(p_content_id)));

  SELECT id INTO v_existing
  FROM public.gh_judgment_settlements
  WHERE content_id = trim(p_content_id)
    AND settlement_epoch = trim(p_settlement_epoch);

  IF v_existing IS NOT NULL THEN
    RETURN jsonb_build_object(
      'ok', true, 'idempotent', true, 'settlementId', v_existing, 'ghcMutated', false
    );
  END IF;

  -- Quality delta is a signal, not money. Bound it.
  p_quality_delta := greatest(-25, least(25, coalesce(p_quality_delta, 0)));

  INSERT INTO public.gh_judgment_settlements (
    content_id, settlement_epoch, confidence, consensus_choice, quality_delta, metadata
  ) VALUES (
    trim(p_content_id),
    trim(p_settlement_epoch),
    greatest(0, least(100, coalesce(p_confidence, 0))),
    nullif(trim(coalesce(p_consensus, '')), ''),
    p_quality_delta,
    jsonb_build_object('status', v_status, 'engine', 'ghpv-1b', 'antiWhaleShare', 0.12)
  )
  RETURNING id INTO v_id;

  IF jsonb_typeof(p_effects) = 'array' THEN
    FOR v_effect IN SELECT * FROM jsonb_array_elements(p_effects)
    LOOP
      v_align := coalesce(v_effect->>'alignment', 'unresolved');
      IF v_align NOT IN ('aligned', 'misaligned', 'neutral', 'unresolved', 'protected') THEN
        v_align := 'unresolved';
      END IF;
      v_delta := coalesce((v_effect->>'jcsDelta')::numeric, 0);
      IF v_align IN ('unresolved', 'protected', 'neutral') THEN
        v_delta := 0;
      END IF;
      v_delta := greatest(-2.5, least(2.5, v_delta));
      v_jcs := greatest(0, least(100, coalesce((v_effect->>'nextJcs')::numeric, 50)));
      v_integrity := greatest(0, least(100, coalesce((v_effect->>'nextIntegrity')::numeric, 70)));

      v_key := 'judgment:' || trim(p_content_id) || ':' || trim(p_settlement_epoch)
        || ':' || coalesce(v_effect->>'reviewerId', '');
      INSERT INTO public.gh_judgment_events (
        settlement_id, reviewer_id, choice, alignment, jcs_delta, idempotency_key
      ) VALUES (
        v_id,
        coalesce(v_effect->>'reviewerId', ''),
        CASE
          WHEN coalesce(v_effect->>'choice', 'neutral') IN ('upvote', 'downvote', 'neutral')
          THEN coalesce(v_effect->>'choice', 'neutral')
          ELSE 'neutral'
        END,
        v_align,
        v_delta,
        v_key
      )
      ON CONFLICT (idempotency_key) DO NOTHING;

      IF coalesce(v_effect->>'reviewerId', '') <> '' AND v_effect ? 'nextJcs' THEN
        INSERT INTO public.gh_curator_calibration (
          user_id, jcs, integrity_score, correct_count, incorrect_count,
          unresolved_count, curation_power, updated_at
        ) VALUES (
          v_effect->>'reviewerId',
          v_jcs,
          v_integrity,
          greatest(0, coalesce((v_effect->>'correctCount')::integer, 0)),
          greatest(0, coalesce((v_effect->>'incorrectCount')::integer, 0)),
          greatest(0, coalesce((v_effect->>'unresolvedCount')::integer, 0)),
          greatest(0, least(100, coalesce((v_effect->>'curationPower')::numeric, 1))),
          now()
        )
        ON CONFLICT (user_id) DO UPDATE SET
          jcs = EXCLUDED.jcs,
          integrity_score = EXCLUDED.integrity_score,
          correct_count = EXCLUDED.correct_count,
          incorrect_count = EXCLUDED.incorrect_count,
          unresolved_count = EXCLUDED.unresolved_count,
          curation_power = EXCLUDED.curation_power,
          updated_at = now();
      END IF;
    END LOOP;
  END IF;

  UPDATE public.gh_content_quality_state
  SET
    settlement_status = CASE
      WHEN settlement_status = 'quarantined' THEN 'quarantined'
      WHEN v_status = 'settled' THEN 'settled'
      WHEN v_status = 'unresolved' THEN 'unresolved'
      ELSE 'open'
    END,
    confidence = greatest(0, least(100, coalesce(p_confidence, 0))),
    quality_score = greatest(-100, least(100, quality_score + p_quality_delta)),
    settled_at = CASE WHEN v_status = 'settled' THEN now() ELSE settled_at END,
    updated_at = now()
  WHERE content_id = trim(p_content_id);

  RETURN jsonb_build_object(
    'ok', true, 'idempotent', false, 'settlementId', v_id, 'status', v_status, 'ghcMutated', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gh_ghpv_commit_settlement(
  text, text, text, text, numeric, numeric, jsonb
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gh_ghpv_commit_settlement(
  text, text, text, text, numeric, numeric, jsonb
) TO service_role;

COMMENT ON FUNCTION public.gh_ghpv_commit_settlement(text, text, text, text, numeric, numeric, jsonb) IS
  'GHPV-1B commit with DB-enforced JCS 0-100 and delta ±2.5. No GHC.';


-- Reviewed curation source contract: supabase/migrations/20261023030002_gh_reputation_curation_intelligence_v2.sql
-- =============================================================================
-- GreenHaven Phase 34 — Reputation + Curation Intelligence V2
-- Server-authoritative trust dimensions, curation guardrails, and quality snapshots.
-- NO GHC minting. NO wallet-balance voting power. Service-role RPCs only.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.gh_reputation_intelligence (
  user_id text PRIMARY KEY,
  creator_quality numeric(8,4) NOT NULL DEFAULT 0 CHECK (creator_quality >= 0 AND creator_quality <= 100),
  judgment_calibration numeric(8,4) NOT NULL DEFAULT 50 CHECK (judgment_calibration >= 0 AND judgment_calibration <= 100),
  community_integrity numeric(8,4) NOT NULL DEFAULT 70 CHECK (community_integrity >= 0 AND community_integrity <= 100),
  economic_value numeric(8,4) NOT NULL DEFAULT 0 CHECK (economic_value >= 0 AND economic_value <= 100),
  growth_xp numeric(12,4) NOT NULL DEFAULT 0 CHECK (growth_xp >= 0),
  curation_power numeric(12,6) NOT NULL DEFAULT 0.25 CHECK (curation_power >= 0 AND curation_power <= 25),
  risk_score numeric(8,4) NOT NULL DEFAULT 0 CHECK (risk_score >= 0 AND risk_score <= 100),
  curation_eligible boolean NOT NULL DEFAULT true,
  model_version text NOT NULL DEFAULT 'rep-curation-v2',
  calculated_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.gh_reputation_intelligence ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gh_reputation_intelligence_no_client ON public.gh_reputation_intelligence;
CREATE POLICY gh_reputation_intelligence_no_client ON public.gh_reputation_intelligence FOR ALL USING(false) WITH CHECK(false);

CREATE TABLE IF NOT EXISTS public.gh_curator_activity_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  post_id text NOT NULL,
  author_id text NOT NULL,
  action text NOT NULL CHECK (action IN ('upvote','downvote','neutral')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gh_curator_activity_user_nonempty CHECK(length(trim(user_id)) > 0),
  CONSTRAINT gh_curator_activity_post_nonempty CHECK(length(trim(post_id)) > 0),
  CONSTRAINT gh_curator_activity_author_nonempty CHECK(length(trim(author_id)) > 0)
);
CREATE INDEX IF NOT EXISTS idx_gh_curator_activity_user_time ON public.gh_curator_activity_events(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gh_curator_activity_user_day_post ON public.gh_curator_activity_events(user_id,created_at,post_id);
ALTER TABLE public.gh_curator_activity_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gh_curator_activity_no_client ON public.gh_curator_activity_events;
CREATE POLICY gh_curator_activity_no_client ON public.gh_curator_activity_events FOR ALL USING(false) WITH CHECK(false);

CREATE TABLE IF NOT EXISTS public.gh_reputation_intelligence_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  creator_quality numeric(8,4) NOT NULL,
  judgment_calibration numeric(8,4) NOT NULL,
  community_integrity numeric(8,4) NOT NULL,
  economic_value numeric(8,4) NOT NULL,
  growth_xp numeric(12,4) NOT NULL,
  curation_power numeric(12,6) NOT NULL,
  risk_score numeric(8,4) NOT NULL,
  model_version text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_gh_rep_int_history_user_time ON public.gh_reputation_intelligence_history(user_id,created_at DESC);
ALTER TABLE public.gh_reputation_intelligence_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gh_reputation_intelligence_history_no_client ON public.gh_reputation_intelligence_history;
CREATE POLICY gh_reputation_intelligence_history_no_client ON public.gh_reputation_intelligence_history FOR ALL USING(false) WITH CHECK(false);

-- Server calculation. This is a trust/ranking signal, never a financial balance.
CREATE OR REPLACE FUNCTION public.gh_reputation_intelligence_refresh(p_user_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  v_user text := trim(coalesce(p_user_id,''));
  v_total integer := 0; v_level integer := 1;
  v_jcs numeric := 50; v_integrity numeric := 70;
  v_cqs numeric := 0; v_cis numeric := 70; v_evs numeric := 0; v_xp numeric := 0;
  v_cp numeric := 0.25; v_risk numeric := 0;
  v_votes integer := 0; v_distinct integer := 0; v_same_author integer := 0; v_rapid integer := 0;
  v_tip_count integer := 0; v_order_count integer := 0;
  v_diversity numeric := 1; v_author_concentration numeric := 0; v_rapid_ratio numeric := 0;
  v_id uuid;
BEGIN
  IF v_user='' THEN RETURN jsonb_build_object('ok',false,'error','USER_REQUIRED'); END IF;
  SELECT coalesce(total_points,0),coalesce(level,1) INTO v_total,v_level FROM public.gh_reputation_state WHERE user_id=v_user;
  SELECT coalesce(jcs,50),coalesce(integrity_score,70) INTO v_jcs,v_integrity FROM public.gh_curator_calibration WHERE user_id=v_user;

  SELECT coalesce(avg(greatest(0,least(100,q.quality_score))),0)
    INTO v_cqs
  FROM public.gh_content_quality_signals q
  JOIN public.gh_posts p ON p.id=q.content_id
  WHERE p.author_id=v_user AND p.deleted_at IS NULL;

  SELECT count(*),count(distinct post_id)
    INTO v_votes,v_distinct
  FROM public.gh_curator_activity_events
  WHERE user_id=v_user AND created_at >= current_date;
  SELECT count(*) INTO v_same_author
  FROM public.gh_curator_activity_events a
  WHERE a.user_id=v_user AND a.created_at >= current_date
    AND a.author_id IN (SELECT author_id FROM public.gh_curator_activity_events WHERE user_id=v_user AND created_at >= current_date GROUP BY author_id ORDER BY count(*) DESC LIMIT 1);
  SELECT count(*) INTO v_rapid
  FROM public.gh_curator_activity_events
  WHERE user_id=v_user AND created_at >= now() - interval '10 minutes';
  IF v_votes > 0 THEN
    v_diversity := greatest(0,least(1,v_distinct::numeric/v_votes::numeric));
    v_author_concentration := greatest(0,least(1,v_same_author::numeric/v_votes::numeric));
    v_rapid_ratio := greatest(0,least(1,v_rapid::numeric/20));
  END IF;
  -- CIS rewards independent, diversified participation; it is not a popularity score.
  v_cis := greatest(0,least(100,50 + 50*v_diversity - 25*v_author_concentration));

  BEGIN
    SELECT count(*) INTO v_tip_count FROM public.gh_tip_settlements WHERE creator_id=v_user AND status IN ('payable','paid');
  EXCEPTION WHEN undefined_table THEN v_tip_count := 0; END;
  BEGIN
    SELECT count(*) INTO v_order_count FROM public.gh_marketplace_orders WHERE seller_id=v_user AND status='completed' AND payment_status='verified';
  EXCEPTION WHEN undefined_table THEN v_order_count := 0; END;
  v_evs := least(100, ln(1 + v_tip_count + v_order_count) * 20);
  v_xp := v_total;

  v_risk := least(100, v_author_concentration*60 + v_rapid_ratio*40);
  v_cp := greatest(0.25, least(25,
    (0.35 + (least(15,greatest(1,v_level)) / 15.0) * 0.65) *
    (0.4 + (greatest(0,least(100,v_jcs))/100.0) * 0.6) *
    (0.5 + (greatest(0,least(100,v_integrity))/100.0) * 0.5) *
    (0.5 + v_diversity*0.5) *
    (1 - v_risk/100.0) * 8
  ));

  INSERT INTO public.gh_reputation_intelligence(user_id,creator_quality,judgment_calibration,community_integrity,economic_value,growth_xp,curation_power,risk_score,curation_eligible,model_version,calculated_at,updated_at)
  VALUES(v_user,v_cqs,v_jcs,v_cis,v_evs,v_xp,v_cp,v_risk,v_risk < 70,'rep-curation-v2',now(),now())
  ON CONFLICT(user_id) DO UPDATE SET
    creator_quality=EXCLUDED.creator_quality, judgment_calibration=EXCLUDED.judgment_calibration,
    community_integrity=EXCLUDED.community_integrity, economic_value=EXCLUDED.economic_value,
    growth_xp=EXCLUDED.growth_xp, curation_power=EXCLUDED.curation_power,
    risk_score=EXCLUDED.risk_score, curation_eligible=EXCLUDED.curation_eligible,
    model_version=EXCLUDED.model_version, calculated_at=now(), updated_at=now()
  RETURNING id INTO v_id;

  INSERT INTO public.gh_reputation_intelligence_history(user_id,creator_quality,judgment_calibration,community_integrity,economic_value,growth_xp,curation_power,risk_score,model_version)
  VALUES(v_user,v_cqs,v_jcs,v_cis,v_evs,v_xp,v_cp,v_risk,'rep-curation-v2');

  RETURN jsonb_build_object('ok',true,'userId',v_user,'totalPoints',v_total,'level',v_level,
    'creatorQuality',round(v_cqs,4),'judgmentCalibration',round(v_jcs,4),'communityIntegrity',round(v_cis,4),
    'economicValue',round(v_evs,4),'growthXp',v_xp,'curationPower',round(v_cp,6),'riskScore',round(v_risk,4),
    'curationEligible',v_risk < 70,'dailyVotes',v_votes,'dailyDistinctPosts',v_distinct);
END; $$;
REVOKE ALL ON FUNCTION public.gh_reputation_intelligence_refresh(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_reputation_intelligence_refresh(text) TO service_role;

-- Atomic curation guard. It validates visibility/blocks, self-curation, daily mutation volume,
-- and rapid/concentrated activity before a vote is committed.
CREATE OR REPLACE FUNCTION public.gh_curation_preflight(p_post_id text,p_user_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  v_post public.gh_posts%ROWTYPE; v_info jsonb; v_votes integer; v_distinct integer; v_rapid integer;
  v_risk numeric := 0; v_author_count integer := 0; v_remaining integer;
BEGIN
  SELECT * INTO v_post FROM public.gh_posts WHERE id=trim(coalesce(p_post_id,'')) AND deleted_at IS NULL;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'eligible',false,'error','NOT_FOUND'); END IF;
  IF trim(coalesce(p_user_id,''))='' THEN RETURN jsonb_build_object('ok',false,'eligible',false,'error','ACTOR_REQUIRED'); END IF;
  IF v_post.author_id=trim(p_user_id) THEN RETURN jsonb_build_object('ok',false,'eligible',false,'error','SELF_CURATION_FORBIDDEN'); END IF;
  IF EXISTS(SELECT 1 FROM public.ghc_user_blocks b WHERE (b.blocker_id=trim(p_user_id) AND b.blocked_id=v_post.author_id) OR (b.blocker_id=v_post.author_id AND b.blocked_id=trim(p_user_id))) THEN
    RETURN jsonb_build_object('ok',false,'eligible',false,'error','FORBIDDEN');
  END IF;
  IF v_post.visibility='followers' AND NOT EXISTS(SELECT 1 FROM public.gh_follows f WHERE f.follower_id=trim(p_user_id) AND f.following_id=v_post.author_id) THEN
    RETURN jsonb_build_object('ok',false,'eligible',false,'error','FORBIDDEN');
  END IF;
  IF v_post.visibility NOT IN ('public','followers') THEN RETURN jsonb_build_object('ok',false,'eligible',false,'error','FORBIDDEN'); END IF;

  SELECT count(*),count(distinct post_id) INTO v_votes,v_distinct FROM public.gh_curator_activity_events WHERE user_id=trim(p_user_id) AND created_at>=current_date;
  SELECT count(*) INTO v_rapid FROM public.gh_curator_activity_events WHERE user_id=trim(p_user_id) AND created_at>=now()-interval '10 minutes';
  SELECT count(*) INTO v_author_count FROM public.gh_curator_activity_events WHERE user_id=trim(p_user_id) AND author_id=v_post.author_id AND created_at>=current_date;
  IF v_votes>0 THEN v_risk:=least(100,(v_author_count::numeric/v_votes::numeric)*60 + least(1,v_rapid::numeric/20)*40); END IF;
  v_remaining:=greatest(0,120-v_votes);
  IF v_votes>=120 THEN RETURN jsonb_build_object('ok',false,'eligible',false,'error','DAILY_CURATION_LIMIT','riskScore',v_risk,'remaining',0); END IF;
  IF v_risk>=70 THEN RETURN jsonb_build_object('ok',false,'eligible',false,'error','CURATION_REVIEW_REQUIRED','riskScore',v_risk,'remaining',v_remaining); END IF;
  RETURN jsonb_build_object('ok',true,'eligible',true,'riskScore',v_risk,'remaining',v_remaining,'dailyVotes',v_votes,'dailyDistinctPosts',v_distinct);
END; $$;
REVOKE ALL ON FUNCTION public.gh_curation_preflight(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_curation_preflight(text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.gh_curation_activity_record(p_post_id text,p_user_id text,p_action text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_author text; v_count integer;
BEGIN
  SELECT author_id INTO v_author FROM public.gh_posts WHERE id=trim(p_post_id) AND deleted_at IS NULL;
  IF v_author IS NULL THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
  INSERT INTO public.gh_curator_activity_events(user_id,post_id,author_id,action) VALUES(trim(p_user_id),trim(p_post_id),v_author,lower(trim(p_action)));
  SELECT count(*) INTO v_count FROM public.gh_curator_activity_events WHERE user_id=trim(p_user_id) AND created_at>=current_date;
  RETURN jsonb_build_object('ok',true,'dailyVotes',v_count,'remaining',greatest(0,120-v_count));
END; $$;
REVOKE ALL ON FUNCTION public.gh_curation_activity_record(text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_curation_activity_record(text,text,text) TO service_role;

-- Public-safe intelligence projection. It intentionally omits risk internals and wallet/economy balances.
CREATE OR REPLACE FUNCTION public.gh_reputation_intelligence_get(p_user_id text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.gh_reputation_intelligence%ROWTYPE; rep public.gh_reputation_state%ROWTYPE;
BEGIN
  SELECT * INTO r FROM public.gh_reputation_intelligence WHERE user_id=trim(coalesce(p_user_id,''));
  SELECT * INTO rep FROM public.gh_reputation_state WHERE user_id=trim(coalesce(p_user_id,''));
  IF NOT FOUND AND r.user_id IS NULL THEN RETURN jsonb_build_object('ok',true,'userId',trim(p_user_id),'available',false); END IF;
  RETURN jsonb_build_object('ok',true,'available',true,'userId',trim(p_user_id),'level',coalesce(rep.level,1),
    'totalPoints',coalesce(rep.total_points,0),'creatorQuality',coalesce(r.creator_quality,0),
    'judgmentCalibration',coalesce(r.judgment_calibration,50),'communityIntegrity',coalesce(r.community_integrity,70),
    'economicValue',coalesce(r.economic_value,0),'growthXp',coalesce(r.growth_xp,0),
    'curationPower',coalesce(r.curation_power,0.25),'calculatedAt',r.calculated_at,'modelVersion',coalesce(r.model_version,'rep-curation-v2'));
END; $$;
REVOKE ALL ON FUNCTION public.gh_reputation_intelligence_get(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_reputation_intelligence_get(text) TO service_role;

COMMENT ON TABLE public.gh_reputation_intelligence IS 'Server-derived multi-dimensional reputation intelligence. Not currency and not client-writable.';
COMMENT ON TABLE public.gh_curator_activity_events IS 'Auditable curation activity used for daily limits and abuse-resistant integrity signals.';
COMMENT ON FUNCTION public.gh_curation_preflight(text,text) IS 'Atomic-path curation guard: visibility, self-vote, block, daily volume, concentration and rapid-activity checks.';


-- Replace the atomic curation pipeline so V2 guardrails are inside the same transaction.
CREATE OR REPLACE FUNCTION public.gh_post_curation_set_with_reward(
  p_post_id text,
  p_user_id text,
  p_choice text,
  p_percentage numeric DEFAULT 100,
  p_curation_weight numeric DEFAULT 0,
  p_judgment_mode text DEFAULT 'useful'
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE
  v_guard jsonb;
  v_vote jsonb;
  v_choice text;
  v_reward jsonb := jsonb_build_object('ok', true, 'credited', false, 'amount', 0, 'reason', 'NO_REWARD_FOR_NON_UPVOTE');
  v_weighted jsonb;
  v_weight numeric(18,6) := greatest(0, least(coalesce(p_curation_weight,0),1000000));
  v_percentage numeric(5,2) := round(coalesce(p_percentage,100),2);
BEGIN
  IF v_percentage < 0 OR v_percentage > 100 THEN RETURN jsonb_build_object('ok',false,'error','INVALID_PERCENTAGE'); END IF;
  v_guard := public.gh_curation_preflight(p_post_id,p_user_id);
  IF coalesce((v_guard->>'ok')::boolean,false) IS NOT TRUE OR coalesce((v_guard->>'eligible')::boolean,false) IS NOT TRUE THEN
    RETURN v_guard;
  END IF;

  v_vote := public.gh_post_curation_set(p_post_id,p_user_id,p_choice);
  IF coalesce((v_vote->>'ok')::boolean,false) IS NOT TRUE THEN RETURN v_vote; END IF;
  v_choice := coalesce(v_vote->>'choice','neutral');

  IF v_choice IN ('upvote','downvote') THEN
    UPDATE public.gh_post_curations SET reward_percentage=v_percentage,updated_at=now()
      WHERE post_id=trim(p_post_id) AND user_id=trim(p_user_id);
  END IF;
  IF v_choice='upvote' THEN
    v_reward := public.ghc_curation_reward_credit(p_user_id,p_post_id,v_choice,v_percentage);
    IF coalesce((v_reward->>'ok')::boolean,false) IS NOT TRUE THEN
      RAISE EXCEPTION 'Curation reward evaluation failed: %',coalesce(v_reward->>'error','REWARD_EVALUATION_FAILED');
    END IF;
  END IF;

  v_weighted := public.gh_ghpv_record_curation_weight(
    p_post_id,p_user_id,v_choice,
    CASE WHEN v_choice='neutral' THEN 0 ELSE v_weight*(v_percentage/100) END,
    p_judgment_mode
  );
  IF coalesce((v_weighted->>'ok')::boolean,false) IS NOT TRUE THEN
    RAISE EXCEPTION 'GHPV curation weight update failed: %',coalesce(v_weighted->>'error','GHPV_WEIGHT_UPDATE_FAILED');
  END IF;

  PERFORM public.gh_curation_activity_record(p_post_id,p_user_id,v_choice);
  RETURN v_vote || jsonb_build_object('reward',v_reward,'ghpv',v_weighted,'rewardPercentage',v_percentage,'guard',v_guard);
END;
$$;
REVOKE ALL ON FUNCTION public.gh_post_curation_set_with_reward(text,text,text,numeric,numeric,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_post_curation_set_with_reward(text,text,text,numeric,numeric,text) TO service_role;
COMMENT ON FUNCTION public.gh_post_curation_set_with_reward(text,text,text,numeric,numeric,text) IS 'Phase 34 atomic curation: V2 guardrails + vote + reward decision + active GHPV weight + activity audit. No GHC minting.';


-- Reviewed curation source contract: supabase/migrations/20261106080001_gh_reputation_intelligence_refresh_recovery.sql
-- Correct curation intelligence refresh recovery.
-- Fixes two source defects in 20261023030002_gh_reputation_curation_intelligence_v2.sql:
-- 1) the intelligence table has no `id` column, so RETURNING id always fails;
-- 2) plain SELECT INTO overwrites defaults with NULL for users without reputation/calibration rows.
-- This migration changes no vote weight policy, GHC balance, rewards, or access grants.

CREATE OR REPLACE FUNCTION public.gh_reputation_intelligence_refresh(p_user_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  v_user text := trim(coalesce(p_user_id,''));
  v_total integer := 0; v_level integer := 1;
  v_jcs numeric := 50; v_integrity numeric := 70;
  v_cqs numeric := 0; v_cis numeric := 70; v_evs numeric := 0; v_xp numeric := 0;
  v_cp numeric := 0.25; v_risk numeric := 0;
  v_votes integer := 0; v_distinct integer := 0; v_same_author integer := 0; v_rapid integer := 0;
  v_tip_count integer := 0; v_order_count integer := 0;
  v_diversity numeric := 1; v_author_concentration numeric := 0; v_rapid_ratio numeric := 0;
BEGIN
  IF v_user='' THEN RETURN jsonb_build_object('ok',false,'error','USER_REQUIRED'); END IF;
  -- Aggregate SELECTs always return one row, including for a brand-new user.
  -- Plain SELECT INTO would overwrite initialized defaults with NULL when absent.
  SELECT coalesce(max(total_points),0),coalesce(max(level),1)
    INTO v_total,v_level FROM public.gh_reputation_state WHERE user_id=v_user;
  SELECT coalesce(max(jcs),50),coalesce(max(integrity_score),70)
    INTO v_jcs,v_integrity FROM public.gh_curator_calibration WHERE user_id=v_user;

  SELECT coalesce(avg(greatest(0,least(100,q.quality_score))),0)
    INTO v_cqs
  FROM public.gh_content_quality_signals q
  JOIN public.gh_posts p ON p.id=q.content_id
  WHERE p.author_id=v_user AND p.deleted_at IS NULL;

  SELECT count(*),count(distinct post_id)
    INTO v_votes,v_distinct
  FROM public.gh_curator_activity_events
  WHERE user_id=v_user AND created_at >= current_date;
  SELECT count(*) INTO v_same_author
  FROM public.gh_curator_activity_events a
  WHERE a.user_id=v_user AND a.created_at >= current_date
    AND a.author_id IN (SELECT author_id FROM public.gh_curator_activity_events WHERE user_id=v_user AND created_at >= current_date GROUP BY author_id ORDER BY count(*) DESC LIMIT 1);
  SELECT count(*) INTO v_rapid
  FROM public.gh_curator_activity_events
  WHERE user_id=v_user AND created_at >= now() - interval '10 minutes';
  IF v_votes > 0 THEN
    v_diversity := greatest(0,least(1,v_distinct::numeric/v_votes::numeric));
    v_author_concentration := greatest(0,least(1,v_same_author::numeric/v_votes::numeric));
    v_rapid_ratio := greatest(0,least(1,v_rapid::numeric/20));
  END IF;
  -- CIS rewards independent, diversified participation; it is not a popularity score.
  v_cis := greatest(0,least(100,50 + 50*v_diversity - 25*v_author_concentration));

  BEGIN
    SELECT count(*) INTO v_tip_count FROM public.gh_tip_settlements WHERE creator_id=v_user AND status IN ('payable','paid');
  EXCEPTION WHEN undefined_table THEN v_tip_count := 0; END;
  BEGIN
    SELECT count(*) INTO v_order_count FROM public.gh_marketplace_orders WHERE seller_id=v_user AND status='completed' AND payment_status='verified';
  EXCEPTION WHEN undefined_table THEN v_order_count := 0; END;
  v_evs := least(100, ln(1 + v_tip_count + v_order_count) * 20);
  v_xp := v_total;

  v_risk := least(100, v_author_concentration*60 + v_rapid_ratio*40);
  v_cp := greatest(0.25, least(25,
    (0.35 + (least(15,greatest(1,v_level)) / 15.0) * 0.65) *
    (0.4 + (greatest(0,least(100,v_jcs))/100.0) * 0.6) *
    (0.5 + (greatest(0,least(100,v_integrity))/100.0) * 0.5) *
    (0.5 + v_diversity*0.5) *
    (1 - v_risk/100.0) * 8
  ));

  INSERT INTO public.gh_reputation_intelligence(user_id,creator_quality,judgment_calibration,community_integrity,economic_value,growth_xp,curation_power,risk_score,curation_eligible,model_version,calculated_at,updated_at)
  VALUES(v_user,v_cqs,v_jcs,v_cis,v_evs,v_xp,v_cp,v_risk,v_risk < 70,'rep-curation-v2',now(),now())
  ON CONFLICT(user_id) DO UPDATE SET
    creator_quality=EXCLUDED.creator_quality, judgment_calibration=EXCLUDED.judgment_calibration,
    community_integrity=EXCLUDED.community_integrity, economic_value=EXCLUDED.economic_value,
    growth_xp=EXCLUDED.growth_xp, curation_power=EXCLUDED.curation_power,
    risk_score=EXCLUDED.risk_score, curation_eligible=EXCLUDED.curation_eligible,
    model_version=EXCLUDED.model_version, calculated_at=now(), updated_at=now();

  INSERT INTO public.gh_reputation_intelligence_history(user_id,creator_quality,judgment_calibration,community_integrity,economic_value,growth_xp,curation_power,risk_score,model_version)
  VALUES(v_user,v_cqs,v_jcs,v_cis,v_evs,v_xp,v_cp,v_risk,'rep-curation-v2');

  RETURN jsonb_build_object('ok',true,'userId',v_user,'totalPoints',v_total,'level',v_level,
    'creatorQuality',round(v_cqs,4),'judgmentCalibration',round(v_jcs,4),'communityIntegrity',round(v_cis,4),
    'economicValue',round(v_evs,4),'growthXp',v_xp,'curationPower',round(v_cp,6),'riskScore',round(v_risk,4),
    'curationEligible',v_risk < 70,'dailyVotes',v_votes,'dailyDistinctPosts',v_distinct);
END; $$;

REVOKE ALL ON FUNCTION public.gh_reputation_intelligence_refresh(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_reputation_intelligence_refresh(text) TO service_role;
COMMENT ON FUNCTION public.gh_reputation_intelligence_refresh(text) IS
  'Refreshes server-owned reputation intelligence; safely initializes new users and writes snapshots without assuming a surrogate id column.';


-- Mainnet curation reward percentage storage.
ALTER TABLE public.gh_post_curations ADD COLUMN IF NOT EXISTS reward_percentage numeric(5,2) NOT NULL DEFAULT 100;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.gh_post_curations'::regclass AND conname='gh_post_curations_reward_percentage_range_check') THEN ALTER TABLE public.gh_post_curations ADD CONSTRAINT gh_post_curations_reward_percentage_range_check CHECK (reward_percentage BETWEEN 0 AND 100); END IF; END $$;

-- Final Mainnet curation preflight and atomic wrapper; reward credit deliberately held.
-- Phase 1 deep completion: align curation eligibility with canonical post visibility,
-- serialize per-user daily limits, and make community-feed cursor ordering deterministic.
-- No wallet, GHC issuance, Pi payment, or reward settlement. Harden the internal GHPV writer to server-only access.

CREATE INDEX IF NOT EXISTS idx_gh_curator_activity_user_day_author
  ON public.gh_curator_activity_events (user_id, created_at DESC, author_id);

CREATE OR REPLACE FUNCTION public.gh_curation_preflight(
  p_post_id text,
  p_user_id text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_post public.gh_posts%ROWTYPE;
  v_user text := trim(coalesce(p_user_id, ''));
  v_post_id text := trim(coalesce(p_post_id, ''));
  v_votes integer := 0;
  v_distinct integer := 0;
  v_rapid integer := 0;
  v_author_count integer := 0;
  v_risk numeric := 0;
  v_remaining integer := 0;
BEGIN
  IF v_user = '' OR length(v_user) > 256 THEN
    RETURN jsonb_build_object('ok', false, 'eligible', false, 'error', 'ACTOR_REQUIRED');
  END IF;
  IF v_post_id = '' OR length(v_post_id) > 128 THEN
    RETURN jsonb_build_object('ok', false, 'eligible', false, 'error', 'CONTENT_REQUIRED');
  END IF;

  SELECT * INTO v_post
  FROM public.gh_posts
  WHERE id = v_post_id
    AND deleted_at IS NULL
    AND archived_at IS NULL;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'eligible', false, 'error', 'NOT_FOUND');
  END IF;

  -- Product policy is explicit: authors cannot curate their own posts.
  -- This matches the final canonical write RPC; older allow-self-curation
  -- migrations are historical and are superseded by this enforced policy.
  IF v_post.author_id = v_user THEN
    RETURN jsonb_build_object('ok', false, 'eligible', false, 'error', 'SELF_CURATION_FORBIDDEN');
  END IF;

  -- Use the same visibility authority as Feed/Profile and the final curation
  -- write RPC. This includes blocks, followers, mutuals, and active community
  -- membership even when a community-bound post is marked public.
  IF NOT public.gh_post_viewer_can_read(v_user, v_post_id) THEN
    RETURN jsonb_build_object('ok', false, 'eligible', false, 'error', 'FORBIDDEN');
  END IF;

  SELECT count(*)::integer, count(DISTINCT post_id)::integer
    INTO v_votes, v_distinct
  FROM public.gh_curator_activity_events
  WHERE user_id = v_user
    AND created_at >= current_date;

  SELECT count(*)::integer
    INTO v_rapid
  FROM public.gh_curator_activity_events
  WHERE user_id = v_user
    AND created_at >= now() - interval '10 minutes';

  SELECT count(*)::integer
    INTO v_author_count
  FROM public.gh_curator_activity_events
  WHERE user_id = v_user
    AND author_id = v_post.author_id
    AND created_at >= current_date;

  IF v_votes > 0 THEN
    v_risk := least(100, (v_author_count::numeric / v_votes::numeric) * 60
      + least(1, v_rapid::numeric / 20) * 40);
  END IF;
  v_remaining := greatest(0, 120 - v_votes);

  IF v_votes >= 120 THEN
    RETURN jsonb_build_object('ok', false, 'eligible', false,
      'error', 'DAILY_CURATION_LIMIT', 'riskScore', v_risk, 'remaining', 0);
  END IF;
  IF v_risk >= 70 THEN
    RETURN jsonb_build_object('ok', false, 'eligible', false,
      'error', 'CURATION_REVIEW_REQUIRED', 'riskScore', v_risk, 'remaining', v_remaining);
  END IF;

  RETURN jsonb_build_object('ok', true, 'eligible', true,
    'riskScore', v_risk, 'remaining', v_remaining,
    'dailyVotes', v_votes, 'dailyDistinctPosts', v_distinct);
END;
$$;

REVOKE ALL ON FUNCTION public.gh_curation_preflight(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_curation_preflight(text, text) TO service_role;
COMMENT ON FUNCTION public.gh_curation_preflight(text, text) IS
  'Phase 1 canonical curation preflight: denies self-curation and applies the same viewer visibility policy as post reads and writes, including active community membership.';

CREATE OR REPLACE FUNCTION public.gh_post_curation_set_with_reward(
  p_post_id text,
  p_user_id text,
  p_choice text,
  p_percentage numeric DEFAULT 100,
  p_curation_weight numeric DEFAULT 0,
  p_judgment_mode text DEFAULT 'useful'
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_user text := trim(coalesce(p_user_id, ''));
  v_guard jsonb;
  v_vote jsonb;
  v_choice text;
  v_reward jsonb := jsonb_build_object(
    'ok', true, 'credited', false, 'amount', 0,
    'reason', 'NO_REWARD_FOR_NON_UPVOTE'
  );
  v_weighted jsonb;
  v_activity jsonb;
  v_weight numeric(18,6) := greatest(0, least(coalesce(p_curation_weight, 0), 1000000));
  v_percentage numeric(5,2) := round(coalesce(p_percentage, 100), 2);
BEGIN
  IF v_user = '' OR length(v_user) > 256 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'ACTOR_REQUIRED');
  END IF;
  IF v_percentage < 0 OR v_percentage > 100 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_PERCENTAGE');
  END IF;

  -- Serialize this user's daily quota across different posts. Without this
  -- lock, concurrent votes on separate posts could all pass the 120/day check.
  PERFORM pg_advisory_xact_lock(
    hashtext('gh_curate_daily:' || v_user || ':' || current_date::text)
  );

  v_guard := public.gh_curation_preflight(p_post_id, v_user);
  IF coalesce((v_guard->>'ok')::boolean, false) IS NOT TRUE
     OR coalesce((v_guard->>'eligible')::boolean, false) IS NOT TRUE THEN
    RETURN v_guard;
  END IF;

  v_vote := public.gh_post_curation_set(p_post_id, v_user, p_choice);
  IF coalesce((v_vote->>'ok')::boolean, false) IS NOT TRUE THEN
    RETURN v_vote;
  END IF;
  v_choice := coalesce(v_vote->>'choice', 'neutral');

  IF v_choice IN ('upvote', 'downvote') THEN
    UPDATE public.gh_post_curations
    SET reward_percentage = v_percentage, updated_at = now()
    WHERE post_id = trim(p_post_id) AND user_id = v_user;
  END IF;

  IF v_choice = 'upvote' THEN
    -- Mainnet curation voting is restored without enabling GHC issuance.
    -- The separate Mainnet reward/issuance approval remains closed.
    v_reward := jsonb_build_object(
      'ok', true, 'credited', false, 'amount', 0,
      'reason', 'MAINNET_REWARD_HOLD'
    );
  END IF;

  v_weighted := public.gh_ghpv_record_curation_weight(
    trim(p_post_id), v_user, v_choice,
    CASE WHEN v_choice = 'neutral' THEN 0 ELSE v_weight * (v_percentage / 100) END,
    p_judgment_mode
  );
  IF coalesce((v_weighted->>'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'GHPV curation weight update failed: %',
      coalesce(v_weighted->>'error', 'GHPV_WEIGHT_UPDATE_FAILED');
  END IF;

  v_activity := public.gh_curation_activity_record(trim(p_post_id), v_user, v_choice);
  IF coalesce((v_activity->>'ok')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Curation activity audit failed: %',
      coalesce(v_activity->>'error', 'CURATION_ACTIVITY_AUDIT_FAILED');
  END IF;

  RETURN v_vote || jsonb_build_object(
    'reward', v_reward,
    'ghpv', v_weighted,
    'rewardPercentage', v_percentage,
    'guard', v_guard
  );
END;
$$;

-- The GHPV weight writer is an internal helper called only from the atomic
-- server-side curation wrapper. Do not expose it as a standalone PostgREST RPC:
-- it accepts user/post identifiers and would bypass canonical visibility,
-- daily quota serialization and mandatory activity auditing.
REVOKE ALL ON FUNCTION public.gh_ghpv_record_curation_weight(text, text, text, numeric, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_ghpv_record_curation_weight(text, text, text, numeric, text) TO service_role;

REVOKE ALL ON FUNCTION public.gh_post_curation_set_with_reward(text, text, text, numeric, numeric, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_post_curation_set_with_reward(text, text, text, numeric, numeric, text) TO service_role;
COMMENT ON FUNCTION public.gh_post_curation_set_with_reward(text, text, text, numeric, numeric, text) IS
  'Atomic Phase 1 curation pipeline: per-user daily serialization, canonical visibility preflight, durable vote, reward-policy evaluation, GHPV SET semantics and mandatory activity audit. No client authority or direct GHC issuance.';

-- The public cursor is expressed in epoch milliseconds. Order on that same
-- precision plus id so the WHERE cursor and ORDER BY use identical keys.


-- Soft-delete GHPV cleanup.
-- =============================================================================
-- 20261022010088_ghpv_soft_delete_quality_cleanup.sql
-- GHPV: when a post is soft-deleted, drop active weights and mark quality open/stale.
--
-- Purpose:
--   Prevent deleted content from contributing to future settlement snapshots.
--   Snapshot already rejects deleted_at IS NOT NULL posts; this cleans residual rows.
--
-- Dependencies:
--   20261022010067_ghpv_active_weight_set_semantics.sql
--   20261022010061_ghpv_judgment_infrastructure.sql
--   gh_posts.deleted_at must exist (social schema)
--
-- Objects:
--   gh_ghpv_cleanup_deleted_content(text)
--
-- Security:
--   SECURITY DEFINER, search_path = public
--   REVOKE PUBLIC; GRANT service_role only
--
-- GHC impact: NONE
--
-- Deployment: Testnet after 20261018. Not applied by this repository change.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.gh_ghpv_cleanup_deleted_content(
  p_content_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted timestamptz;
BEGIN
  IF p_content_id IS NULL OR length(trim(p_content_id)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'CONTENT_REQUIRED');
  END IF;

  SELECT deleted_at INTO v_deleted
  FROM public.gh_posts
  WHERE id = trim(p_content_id);

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  END IF;

  IF v_deleted IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_DELETED');
  END IF;

  DELETE FROM public.gh_ghpv_active_weights
  WHERE content_id = trim(p_content_id);

  UPDATE public.gh_content_quality_state
  SET
    upvote_weight = 0,
    downvote_weight = 0,
    independent_voters = 0,
    settlement_status = CASE
      WHEN settlement_status IN ('settled', 'unresolved', 'quarantined') THEN settlement_status
      ELSE 'open'
    END,
    updated_at = now()
  WHERE content_id = trim(p_content_id);

  RETURN jsonb_build_object(
    'ok', true,
    'contentId', trim(p_content_id),
    'cleaned', true,
    'ghcMutated', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gh_ghpv_cleanup_deleted_content(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gh_ghpv_cleanup_deleted_content(text) TO service_role;

COMMENT ON FUNCTION public.gh_ghpv_cleanup_deleted_content(text) IS
  'GHPV: clear active weights for soft-deleted posts. No GHC.';


-- =============================================================================
-- 20261022010090_ghpv_soft_delete_atomic.sql
-- Fold GHPV cleanup into the authoritative post soft-delete RPC.
--
-- Purpose:
--   When the owner soft-deletes a post, clear active GHPV weights in the same
--   transaction. Clients cannot call cleanup for arbitrary content.
--
-- Dependencies:
--   20261022010036_gh_social_core.sql (gh_post_soft_delete)
--   20261022010088_ghpv_soft_delete_quality_cleanup.sql
--
-- Objects:
--   REPLACE public.gh_post_soft_delete(text, text)
--
-- Security:
--   SECURITY DEFINER, search_path = public
--   Actor must equal post author. No client deleted flag.
--   REVOKE PUBLIC; GRANT service_role (same as prior lockdown)
--
-- Idempotency:
--   Second delete on already-deleted post returns ALREADY_DELETED and does not
--   re-open quality state.
--
-- GHC impact: NONE
-- Deployment: Testnet after 20261019. Not applied by this change.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.gh_post_soft_delete(p_post_id text, p_actor_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_author text;
  v_deleted timestamptz;
  v_cleanup jsonb;
BEGIN
  IF p_post_id IS NULL OR length(trim(p_post_id)) = 0
     OR p_actor_id IS NULL OR length(trim(p_actor_id)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_INPUT');
  END IF;

  SELECT author_id, deleted_at INTO v_author, v_deleted
  FROM public.gh_posts
  WHERE id = trim(p_post_id)
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  END IF;
  IF v_author <> trim(p_actor_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
  END IF;
  IF v_deleted IS NOT NULL THEN
    RETURN jsonb_build_object('ok', true, 'id', trim(p_post_id), 'alreadyDeleted', true, 'ghcMutated', false);
  END IF;

  UPDATE public.gh_posts
  SET deleted_at = now(), updated_at = now()
  WHERE id = trim(p_post_id) AND deleted_at IS NULL;

  -- Same transaction: drop active weights so settlement snapshot cannot include them.
  v_cleanup := public.gh_ghpv_cleanup_deleted_content(trim(p_post_id));

  RETURN jsonb_build_object(
    'ok', true,
    'id', trim(p_post_id),
    'ghpvCleaned', coalesce((v_cleanup->>'ok')::boolean, false),
    'ghcMutated', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gh_post_soft_delete(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gh_post_soft_delete(text, text) TO service_role;

COMMENT ON FUNCTION public.gh_post_soft_delete(text, text) IS
  'Owner soft-delete plus GHPV active-weight cleanup. No client deleted flag. No GHC.';


-- Newly created curation/intelligence tables are server-only and RLS protected.
ALTER TABLE public.gh_content_quality_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_content_quality_state FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.gh_content_quality_state TO service_role;
ALTER TABLE public.gh_curator_calibration ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_curator_calibration FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.gh_curator_calibration TO service_role;
ALTER TABLE public.gh_judgment_settlements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_judgment_settlements FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.gh_judgment_settlements TO service_role;
ALTER TABLE public.gh_judgment_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_judgment_events FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.gh_judgment_events TO service_role;
ALTER TABLE public.gh_ghpv_calibration_applies ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_ghpv_calibration_applies FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.gh_ghpv_calibration_applies TO service_role;
ALTER TABLE public.gh_ghpv_active_weights ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_ghpv_active_weights FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.gh_ghpv_active_weights TO service_role;
ALTER TABLE public.gh_reputation_intelligence ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_reputation_intelligence FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.gh_reputation_intelligence TO service_role;
ALTER TABLE public.gh_curator_activity_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_curator_activity_events FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.gh_curator_activity_events TO service_role;
ALTER TABLE public.gh_reputation_intelligence_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_reputation_intelligence_history FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.gh_reputation_intelligence_history TO service_role;

COMMENT ON COLUMN public.gh_post_curations.reward_percentage IS 'Curation weighting percentage; Mainnet reward credit remains held by the curation RPC until separately approved.';
