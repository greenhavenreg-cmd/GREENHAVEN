-- RUN730 SOURCE-ONLY PROPOSAL — DO NOT APPLY UNTIL DISPOSABLE POSTGRESQL 17 ACCEPTANCE PASSES.
-- Purpose: preserve the documented five-distinct-KYC-passed-Pioneer evidence criterion while
-- allowing GreenHaven's owner-requested operational target of 11 independently verified A2U
-- settlements per eligible network. This proposal is TESTNET ONLY. It does not enable Mainnet A2U.
-- The original table's UNIQUE(pi_app_uid) allowed only one payment per Pioneer, making an
-- 11-payment operational target impossible even when the same KYC-attested Pioneer receives
-- multiple legitimate payouts. Payment ID and txid uniqueness remain mandatory.

ALTER TABLE public.gh_pi_a2u_qualification_transactions
  DROP CONSTRAINT IF EXISTS gh_pi_a2u_qualification_transactions_pi_app_uid_key;

CREATE OR REPLACE FUNCTION public.gh_pi_a2u_qualification_record_transaction(
  p_provider_payment_id text,
  p_txid text,
  p_pi_app_uid text,
  p_recipient_wallet_address text,
  p_amount numeric,
  p_network text,
  p_direction text,
  p_transaction_verified boolean,
  p_developer_completed boolean,
  p_provider_metadata jsonb,
  p_verified_by text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_id uuid;
  v_count integer;
  v_recipient_count integer;
BEGIN
  IF length(trim(coalesce(p_provider_payment_id,''))) NOT BETWEEN 1 AND 200
     OR length(trim(coalesce(p_txid,''))) NOT BETWEEN 8 AND 300
     OR length(trim(coalesce(p_pi_app_uid,''))) < 3
     OR trim(coalesce(p_recipient_wallet_address,'')) !~ '^G[A-Z2-7]{55}$'
     OR coalesce(p_amount,0) <= 0
     OR p_network <> 'Pi Testnet'
     OR p_direction <> 'app_to_user'
     OR p_transaction_verified IS DISTINCT FROM true
     OR p_developer_completed IS DISTINCT FROM true
     OR octet_length(coalesce(p_provider_metadata,'{}'::jsonb)::text) > 16384
     OR length(trim(coalesce(p_verified_by,''))) NOT BETWEEN 2 AND 100 THEN
    RETURN jsonb_build_object('ok',false,'error','PAYMENT_NOT_QUALIFIED');
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.gh_pi_a2u_qualification_recipients r
    WHERE r.pi_app_uid=trim(p_pi_app_uid)
      AND r.kyc_status='fully_passed'
  ) THEN
    RETURN jsonb_build_object('ok',false,'error','FULL_KYC_RECIPIENT_ATTESTATION_REQUIRED');
  END IF;

  INSERT INTO public.gh_pi_a2u_qualification_transactions
    (provider_payment_id,txid,pi_app_uid,recipient_wallet_address,amount,network,direction,
     transaction_verified,developer_completed,provider_metadata,verified_by)
  VALUES
    (trim(p_provider_payment_id),trim(p_txid),trim(p_pi_app_uid),trim(p_recipient_wallet_address),
     p_amount,p_network,p_direction,true,true,coalesce(p_provider_metadata,'{}'::jsonb),trim(p_verified_by))
  ON CONFLICT DO NOTHING
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    RETURN jsonb_build_object('ok',false,'error','PAYMENT_ALREADY_COUNTED');
  END IF;

  SELECT count(*), count(DISTINCT pi_app_uid)
    INTO v_count, v_recipient_count
  FROM public.gh_pi_a2u_qualification_transactions;

  RETURN jsonb_build_object(
    'ok',true,
    'transactionId',v_id,
    'qualifiedCount',v_count,
    'requiredCount',5,
    'uniqueRecipientCount',v_recipient_count,
    'requiredUniqueRecipients',5,
    'qualified',(v_count >= 5 AND v_recipient_count >= 5),
    'operationalTargetCount',11,
    'operationalTargetMet',(v_count >= 11 AND v_recipient_count >= 5)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.gh_pi_a2u_qualification_summary()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT jsonb_build_object(
    'requiredCount',5,
    'requiredUniqueRecipients',5,
    'qualifiedCount',(SELECT count(*) FROM public.gh_pi_a2u_qualification_transactions),
    'uniqueRecipientCount',(SELECT count(DISTINCT pi_app_uid) FROM public.gh_pi_a2u_qualification_transactions),
    'qualified',(
      (SELECT count(*) FROM public.gh_pi_a2u_qualification_transactions) >= 5
      AND (SELECT count(DISTINCT pi_app_uid) FROM public.gh_pi_a2u_qualification_transactions) >= 5
    ),
    'operationalTargetCount',11,
    'operationalTargetMet',(
      (SELECT count(*) FROM public.gh_pi_a2u_qualification_transactions) >= 11
      AND (SELECT count(DISTINCT pi_app_uid) FROM public.gh_pi_a2u_qualification_transactions) >= 5
    ),
    'recipients',coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'ghUserId',r.gh_user_id,'piAppUid',r.pi_app_uid,'kycStatus',r.kyc_status,
        'kycEvidenceRef',r.kyc_evidence_ref,'kycVerifiedAt',r.kyc_verified_at,'verifiedBy',r.verified_by
      ) ORDER BY r.created_at)
      FROM public.gh_pi_a2u_qualification_recipients r
    ),'[]'::jsonb),
    'transactions',coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'providerPaymentId',t.provider_payment_id,'txid',t.txid,'piAppUid',t.pi_app_uid,
        'recipientWalletAddress',t.recipient_wallet_address,'amount',t.amount,'network',t.network,
        'direction',t.direction,'transactionVerified',t.transaction_verified,
        'developerCompleted',t.developer_completed,'verifiedAt',t.verified_at,'verifiedBy',t.verified_by
      ) ORDER BY t.created_at)
      FROM public.gh_pi_a2u_qualification_transactions t
    ),'[]'::jsonb),
    'targetNote','11 is GreenHaven owner-requested operational target; it is not represented as a universal published Pi listing rule.'
  );
$$;

REVOKE ALL ON FUNCTION public.gh_pi_a2u_qualification_record_transaction(text,text,text,text,numeric,text,text,boolean,boolean,jsonb,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_pi_a2u_qualification_summary() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_pi_a2u_qualification_record_transaction(text,text,text,text,numeric,text,text,boolean,boolean,jsonb,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_pi_a2u_qualification_summary() TO service_role;

COMMENT ON TABLE public.gh_pi_a2u_qualification_transactions IS
  'Testnet-only evidence register for independently verified, developer-completed A2U payments to KYC-attested Pioneers. Payment ID and txid are unique; multiple genuine payments per attested Pioneer are permitted. GreenHaven operational target is 11 payments across at least five distinct attested recipients.';
