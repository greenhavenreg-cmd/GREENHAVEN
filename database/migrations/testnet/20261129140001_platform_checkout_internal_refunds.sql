-- RUN529: asset-specific, append-only internal checkout reversals.
-- One posted refund reference per user. This makes GHC refund retries collision-safe.
CREATE UNIQUE INDEX IF NOT EXISTS uq_ghc_platform_refund_user_ref
  ON public.ghc_transactions(user_id, reference_id)
  WHERE kind='purchased' AND status='posted' AND source_event='PLATFORM_PURCHASE_REFUND' AND reference_id IS NOT NULL;

-- Refunds compensate the original debit; they never mutate/delete ledger history.
-- Domain adapters must revoke/void delivery before invoking these RPCs.

CREATE OR REPLACE FUNCTION public.ghc_platform_purchase_refund(
  p_user_id text, p_original_reference text, p_refund_reference text,
  p_amount numeric, p_reason text DEFAULT 'Platform purchase refund'
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  v_user text := NULLIF(trim(COALESCE(p_user_id,'')), '');
  v_original text := NULLIF(trim(COALESCE(p_original_reference,'')), '');
  v_refund text := NULLIF(trim(COALESCE(p_refund_reference,'')), '');
  v_debit public.ghc_transactions%ROWTYPE;
  v_existing public.ghc_transactions%ROWTYPE;
  v_refunded numeric(18,4);
  v_amount numeric(18,4) := abs(COALESCE(p_amount,0));
  v_id uuid;
BEGIN
  IF v_user IS NULL OR length(v_user)>160 OR v_original IS NULL OR length(v_original)>200
     OR v_refund IS NULL OR length(v_refund)>200 OR v_refund=v_original
     OR v_amount<=0 OR v_amount<>round(v_amount,4) THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_REFUND_INPUT');
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('ghc_balance:' || v_user));
  SELECT * INTO v_debit FROM public.ghc_transactions
   WHERE user_id=v_user AND reference_id=v_original AND kind='spent' AND status='posted' FOR SHARE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','ORIGINAL_DEBIT_NOT_FOUND'); END IF;
  SELECT * INTO v_existing FROM public.ghc_transactions
   WHERE user_id=v_user AND reference_id=v_refund AND kind='purchased' AND status='posted' LIMIT 1;
  IF FOUND THEN
    IF v_existing.amount<>v_amount OR v_existing.metadata->>'originalReference'<>v_original THEN
      RETURN jsonb_build_object('ok',false,'error','IDEMPOTENCY_PAYLOAD_CONFLICT');
    END IF;
    RETURN jsonb_build_object('ok',true,'idempotent',true,'transactionId',v_existing.id);
  END IF;
  SELECT COALESCE(sum(amount),0) INTO v_refunded FROM public.ghc_transactions
   WHERE user_id=v_user AND kind='purchased' AND status='posted'
     AND source_event='PLATFORM_PURCHASE_REFUND' AND metadata->>'originalReference'=v_original;
  IF v_refunded+v_amount>abs(v_debit.amount) THEN
    RETURN jsonb_build_object('ok',false,'error','REFUND_EXCEEDS_ORIGINAL_DEBIT');
  END IF;
  INSERT INTO public.ghc_transactions(user_id,kind,amount,status,reason,source_event,reference_id,metadata,posted_at)
  VALUES(v_user,'purchased',v_amount,'posted',left(COALESCE(NULLIF(trim(p_reason),''),'Platform purchase refund'),180),
    'PLATFORM_PURCHASE_REFUND',v_refund,
    jsonb_build_object('originalReference',v_original,'originalTransactionId',v_debit.id,'refundVersion',1),now())
  RETURNING id INTO v_id;
  RETURN jsonb_build_object('ok',true,'idempotent',false,'transactionId',v_id,'originalTransactionId',v_debit.id);
END; $$;
REVOKE ALL ON FUNCTION public.ghc_platform_purchase_refund(text,text,text,numeric,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ghc_platform_purchase_refund(text,text,text,numeric,text) TO service_role;

CREATE OR REPLACE FUNCTION public.gh_earnings_platform_purchase_refund(
  p_user_id text, p_original_reference text, p_refund_reference text,
  p_amount_atomic numeric, p_reason text DEFAULT 'Platform purchase refund'
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  v_user text := NULLIF(trim(COALESCE(p_user_id,'')), '');
  v_original text := NULLIF(trim(COALESCE(p_original_reference,'')), '');
  v_refund text := NULLIF(trim(COALESCE(p_refund_reference,'')), '');
  v_debit public.gh_earnings_ledger_entries%ROWTYPE;
  v_existing public.gh_earnings_ledger_entries%ROWTYPE;
  v_refunded numeric(38,0);
  v_id uuid;
BEGIN
  IF v_user IS NULL OR length(v_user)>160 OR v_original IS NULL OR length(v_original)>200
     OR v_refund IS NULL OR length(v_refund)>200 OR v_refund=v_original
     OR p_amount_atomic IS NULL OR p_amount_atomic<=0 OR trunc(p_amount_atomic)<>p_amount_atomic THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_REFUND_INPUT');
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('gh_earnings:' || v_user,0));
  SELECT * INTO v_debit FROM public.gh_earnings_ledger_entries
   WHERE user_id=v_user AND unique_ref=v_original AND entry_type='debit'
     AND source_kind='system' AND status='available' FOR SHARE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','ORIGINAL_DEBIT_NOT_FOUND'); END IF;
  SELECT * INTO v_existing FROM public.gh_earnings_ledger_entries
   WHERE user_id=v_user AND unique_ref=v_refund;
  IF FOUND THEN
    IF v_existing.entry_type<>'reverse' OR v_existing.related_entry_id<>v_debit.id
       OR v_existing.amount_atomic<>p_amount_atomic OR v_existing.status<>'available' THEN
      RETURN jsonb_build_object('ok',false,'error','IDEMPOTENCY_PAYLOAD_CONFLICT');
    END IF;
    RETURN jsonb_build_object('ok',true,'idempotent',true,'entryId',v_existing.id);
  END IF;
  SELECT COALESCE(sum(amount_atomic),0) INTO v_refunded FROM public.gh_earnings_ledger_entries
   WHERE user_id=v_user AND entry_type='reverse' AND related_entry_id=v_debit.id;
  IF v_refunded+p_amount_atomic>v_debit.amount_atomic THEN
    RETURN jsonb_build_object('ok',false,'error','REFUND_EXCEEDS_ORIGINAL_DEBIT');
  END IF;
  INSERT INTO public.gh_earnings_ledger_entries(
    user_id,asset,entry_type,source_kind,amount_atomic,status,unique_ref,related_entry_id,reason,metadata
  ) VALUES (
    v_user,'PI','reverse','system',p_amount_atomic,'available',v_refund,v_debit.id,
    left(COALESCE(NULLIF(trim(p_reason),''),'Platform purchase refund'),180),
    jsonb_build_object('channel','platform_checkout_refund','originalReference',v_original,'refundVersion',1)
  ) RETURNING id INTO v_id;
  RETURN jsonb_build_object('ok',true,'idempotent',false,'entryId',v_id,'originalEntryId',v_debit.id);
END; $$;
REVOKE ALL ON FUNCTION public.gh_earnings_platform_purchase_refund(text,text,text,numeric,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_earnings_platform_purchase_refund(text,text,text,numeric,text) TO service_role;
