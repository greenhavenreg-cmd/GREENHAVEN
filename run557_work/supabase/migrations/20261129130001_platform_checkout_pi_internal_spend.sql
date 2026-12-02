-- Platform checkout: atomic spend of already-available PI earnings.
-- This does not spend Pi Network wallet funds and does not alter payout flows.
-- PI remains a 1e-7 atomic ledger asset; GHC remains on ghc_execute_spend.

CREATE OR REPLACE FUNCTION public.gh_earnings_spend(
  p_user_id text,
  p_amount_atomic numeric,
  p_unique_ref text,
  p_reason text DEFAULT 'Platform purchase',
  p_purpose text DEFAULT 'other'
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_user text := NULLIF(trim(COALESCE(p_user_id, '')), '');
  v_ref text := NULLIF(trim(COALESCE(p_unique_ref, '')), '');
  v_reason text := left(COALESCE(NULLIF(trim(p_reason), ''), 'Platform purchase'), 180);
  v_purpose text := COALESCE(NULLIF(trim(p_purpose), ''), 'other');
  v_existing public.gh_earnings_ledger_entries%ROWTYPE;
  v_bal jsonb;
  v_available numeric(38,0);
  v_entry public.gh_earnings_ledger_entries%ROWTYPE;
BEGIN
  IF v_user IS NULL OR length(v_user) > 160
     OR v_ref IS NULL OR length(v_ref) > 200
     OR p_amount_atomic IS NULL OR p_amount_atomic <= 0
     OR trunc(p_amount_atomic) <> p_amount_atomic
     OR p_amount_atomic > 99999999999999999999999999999999999999 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_INPUT');
  END IF;
  IF v_purpose NOT IN (
    'marketplace_order', 'membership', 'listing_fee', 'digital_product',
    'service', 'premium_upgrade', 'community_membership', 'messaging_premium',
    'community_create_fee', 'listing_activation_fee', 'other'
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_PURPOSE');
  END IF;

  -- Serialize every PI earnings mutation for this user under the same lock
  -- used by the existing PI earnings ledger and payout reservation routines.
  PERFORM pg_advisory_xact_lock(hashtextextended('gh_earnings:' || v_user, 0));

  SELECT * INTO v_existing
    FROM public.gh_earnings_ledger_entries
   WHERE user_id = v_user AND unique_ref = v_ref;
  IF FOUND THEN
    IF v_existing.entry_type <> 'debit'
       OR v_existing.amount_atomic <> p_amount_atomic
       OR v_existing.source_kind <> 'system'
       OR v_existing.status <> 'available'
       OR COALESCE(v_existing.metadata->>'purpose', '') <> v_purpose THEN
      RETURN jsonb_build_object('ok', false, 'error', 'IDEMPOTENCY_PAYLOAD_CONFLICT');
    END IF;
    RETURN jsonb_build_object(
      'ok', true, 'idempotent', true, 'entryId', v_existing.id,
      'amountAtomic', v_existing.amount_atomic, 'asset', 'PI', 'purpose', v_purpose
    );
  END IF;

  v_bal := public.gh_earnings_balances(v_user, 'PI');
  IF COALESCE((v_bal->>'ok')::boolean, false) IS NOT TRUE THEN
    RETURN jsonb_build_object('ok', false, 'error', 'PI_BALANCE_UNAVAILABLE');
  END IF;
  v_available := COALESCE((v_bal->>'availableAtomic')::numeric, 0);
  IF v_available < p_amount_atomic THEN
    RETURN jsonb_build_object(
      'ok', false, 'error', 'INSUFFICIENT_BALANCE',
      'availableAtomic', v_available, 'requiredAtomic', p_amount_atomic
    );
  END IF;

  INSERT INTO public.gh_earnings_ledger_entries (
    user_id, asset, entry_type, source_kind, amount_atomic, status,
    unique_ref, reason, metadata
  ) VALUES (
    v_user, 'PI', 'debit', 'system', p_amount_atomic, 'available',
    v_ref, v_reason,
    jsonb_build_object('purpose', v_purpose, 'channel', 'platform_checkout')
  ) RETURNING * INTO v_entry;

  RETURN jsonb_build_object(
    'ok', true, 'idempotent', false, 'entryId', v_entry.id,
    'amountAtomic', v_entry.amount_atomic, 'asset', 'PI', 'purpose', v_purpose
  );
EXCEPTION
  WHEN unique_violation THEN
    SELECT * INTO v_existing
      FROM public.gh_earnings_ledger_entries
     WHERE user_id = v_user AND unique_ref = v_ref;
    IF FOUND AND v_existing.entry_type = 'debit'
       AND v_existing.amount_atomic = p_amount_atomic
       AND v_existing.source_kind = 'system'
       AND v_existing.status = 'available'
       AND COALESCE(v_existing.metadata->>'purpose', '') = v_purpose THEN
      RETURN jsonb_build_object('ok', true, 'idempotent', true, 'entryId', v_existing.id,
        'amountAtomic', v_existing.amount_atomic, 'asset', 'PI', 'purpose', v_purpose);
    END IF;
    RETURN jsonb_build_object('ok', false, 'error', 'IDEMPOTENCY_PAYLOAD_CONFLICT');
  WHEN undefined_table OR undefined_column THEN
    RETURN jsonb_build_object('ok', false, 'error', 'SCHEMA_MISMATCH');
END;
$$;

REVOKE ALL ON FUNCTION public.gh_earnings_spend(text, numeric, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_earnings_spend(text, numeric, text, text, text) TO service_role;

COMMENT ON FUNCTION public.gh_earnings_spend IS
  'Platform checkout PI balance debit. Append-only, serialized with payout reservations, idempotent by user/reference, available PI earnings only; no Pi Network wallet or GHC conversion.';
