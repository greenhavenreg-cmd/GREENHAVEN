-- RUN645: serialize immutable referral attribution and distinguish exact retries
-- from attempts to replace an existing inviter. No balances or reward policy change.
CREATE OR REPLACE FUNCTION public.ghc_referral_attribute(
  p_referred_user_id text,
  p_code text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_referred text := NULLIF(btrim(COALESCE(p_referred_user_id, '')), '');
  v_code text := upper(btrim(COALESCE(p_code, '')));
  v_ref public.ghc_referral_codes%ROWTYPE;
  v_existing public.ghc_referral_attributions%ROWTYPE;
BEGIN
  IF v_referred IS NULL OR length(v_referred) > 160
     OR v_code = '' OR length(v_code) > 16 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_INPUT');
  END IF;

  -- Serialize all attribution attempts for one referred account. This makes the
  -- one-time lock deterministic under concurrent requests and avoids surfacing
  -- a raw unique-constraint error to the API.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('ghc_referral_attribution:' || v_referred, 0)
  );

  SELECT * INTO v_existing
    FROM public.ghc_referral_attributions
   WHERE referred_user_id = v_referred;
  IF FOUND THEN
    IF upper(v_existing.code_used) = v_code THEN
      RETURN jsonb_build_object('ok', true, 'idempotent', true,
        'referrerUserId', v_existing.referrer_user_id);
    END IF;
    RETURN jsonb_build_object('ok', false, 'error', 'ALREADY_ATTRIBUTED',
      'referrerUserId', v_existing.referrer_user_id);
  END IF;

  SELECT * INTO v_ref
    FROM public.ghc_referral_codes
   WHERE upper(code) = v_code AND disabled_at IS NULL;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_CODE');
  END IF;
  IF v_ref.user_id = v_referred THEN
    RETURN jsonb_build_object('ok', false, 'error', 'SELF_REFERRAL');
  END IF;

  INSERT INTO public.ghc_referral_attributions
    (referred_user_id, referrer_user_id, code_used)
  VALUES (v_referred, v_ref.user_id, v_ref.code);

  RETURN jsonb_build_object('ok', true, 'idempotent', false,
    'referrerUserId', v_ref.user_id);
END;
$$;

REVOKE ALL ON FUNCTION public.ghc_referral_attribute(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ghc_referral_attribute(text, text) TO service_role;
COMMENT ON FUNCTION public.ghc_referral_attribute(text, text) IS
  'RUN645: immutable, per-account serialized referral attribution; exact-code retries are idempotent and alternate inviter attempts return ALREADY_ATTRIBUTED. Service-role only.';
