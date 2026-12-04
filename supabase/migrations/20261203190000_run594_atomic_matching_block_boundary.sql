-- RUN594: serialize block mutations and match-signal writes on the same user pair.
-- This closes the TOCTOU gap between a block preflight and durable match write.
-- Append-only migration; apply only through the reviewed Testnet migration workflow.

CREATE OR REPLACE FUNCTION public.ghc_match_signal_upsert(
  p_from_user_id text,
  p_to_user_id text,
  p_signal text
)
RETURNS public.ghc_match_signals
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.ghc_match_signals;
  v_pair_key text;
BEGIN
  IF p_from_user_id IS NULL OR p_to_user_id IS NULL
     OR btrim(p_from_user_id) = '' OR btrim(p_to_user_id) = ''
     OR p_from_user_id = p_to_user_id THEN
    RAISE EXCEPTION 'INVALID_PAIR';
  END IF;
  IF p_signal NOT IN ('like', 'pass', 'superlike') THEN
    RAISE EXCEPTION 'INVALID_SIGNAL';
  END IF;

  v_pair_key := least(p_from_user_id, p_to_user_id) || ':' || greatest(p_from_user_id, p_to_user_id);
  PERFORM pg_advisory_xact_lock(hashtextextended(v_pair_key, 0));

  IF EXISTS (
    SELECT 1 FROM public.ghc_user_blocks b
    WHERE (b.blocker_id = p_from_user_id AND b.blocked_id = p_to_user_id)
       OR (b.blocker_id = p_to_user_id AND b.blocked_id = p_from_user_id)
  ) THEN
    RAISE EXCEPTION 'RELATIONSHIP_BLOCKED';
  END IF;

  INSERT INTO public.ghc_match_signals (from_user_id, to_user_id, signal, updated_at)
  VALUES (p_from_user_id, p_to_user_id, p_signal, now())
  ON CONFLICT (from_user_id, to_user_id)
  DO UPDATE SET signal = EXCLUDED.signal, updated_at = now()
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.ghc_match_signal_upsert(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ghc_match_signal_upsert(text, text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.gh_block_set(
  p_blocker_id text,
  p_blocked_id text,
  p_block boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pair_key text;
BEGIN
  IF p_blocker_id IS NULL OR p_blocked_id IS NULL
     OR btrim(p_blocker_id) = '' OR btrim(p_blocked_id) = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_PAIR');
  END IF;
  IF p_blocker_id = p_blocked_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'SELF');
  END IF;

  v_pair_key := least(p_blocker_id, p_blocked_id) || ':' || greatest(p_blocker_id, p_blocked_id);
  PERFORM pg_advisory_xact_lock(hashtextextended(v_pair_key, 0));

  IF p_block THEN
    INSERT INTO public.ghc_user_blocks (blocker_id, blocked_id)
    VALUES (p_blocker_id, p_blocked_id)
    ON CONFLICT DO NOTHING;
    DELETE FROM public.gh_follows
    WHERE (follower_id = p_blocker_id AND following_id = p_blocked_id)
       OR (follower_id = p_blocked_id AND following_id = p_blocker_id);
    DELETE FROM public.ghc_match_signals
    WHERE (from_user_id = p_blocker_id AND to_user_id = p_blocked_id)
       OR (from_user_id = p_blocked_id AND to_user_id = p_blocker_id);
  ELSE
    DELETE FROM public.ghc_user_blocks
    WHERE blocker_id = p_blocker_id AND blocked_id = p_blocked_id;
  END IF;
  RETURN jsonb_build_object('ok', true, 'blocked', p_block);
END;
$$;
