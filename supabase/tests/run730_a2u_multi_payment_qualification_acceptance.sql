-- RUN730 structural acceptance. Run only against a disposable PostgreSQL 17 database
-- after applying the RUN730 proposal to a disposable copy of Testnet.
DO $$
DECLARE
  v_table regclass := to_regclass('public.gh_pi_a2u_qualification_transactions');
  v_record regprocedure := to_regprocedure('public.gh_pi_a2u_qualification_record_transaction(text,text,text,text,numeric,text,text,boolean,boolean,jsonb,text)');
  v_summary regprocedure := to_regprocedure('public.gh_pi_a2u_qualification_summary()');
  v_def text;
BEGIN
  IF v_table IS NULL OR v_record IS NULL OR v_summary IS NULL THEN
    RAISE EXCEPTION 'RUN730_REQUIRED_OBJECT_MISSING';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_constraint c
    WHERE c.conrelid=v_table AND c.contype='u'
      AND pg_get_constraintdef(c.oid)='UNIQUE (pi_app_uid)'
  ) THEN
    RAISE EXCEPTION 'RUN730_RECIPIENT_UNIQUENESS_STILL_BLOCKS_MULTIPLE_PAYMENTS';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint c
    WHERE c.conrelid=v_table AND c.contype='u'
      AND pg_get_constraintdef(c.oid)='UNIQUE (provider_payment_id)'
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_constraint c
    WHERE c.conrelid=v_table AND c.contype='u'
      AND pg_get_constraintdef(c.oid)='UNIQUE (txid)'
  ) THEN
    RAISE EXCEPTION 'RUN730_PAYMENT_ID_OR_TXID_DEDUPLICATION_MISSING';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint c
    WHERE c.conrelid=v_table AND c.contype='f'
      AND pg_get_constraintdef(c.oid) LIKE 'FOREIGN KEY (pi_app_uid)%gh_pi_a2u_qualification_recipients%'
  ) THEN
    RAISE EXCEPTION 'RUN730_KYC_RECIPIENT_FOREIGN_KEY_MISSING';
  END IF;

  v_def := pg_get_functiondef(v_record);
  IF position('FULL_KYC_RECIPIENT_ATTESTATION_REQUIRED' in v_def)=0
     OR position('PAYMENT_ALREADY_COUNTED' in v_def)=0
     OR position('operationalTargetCount' in v_def)=0
     OR position('v_recipient_count >= 5' in v_def)=0 THEN
    RAISE EXCEPTION 'RUN730_RECORD_FUNCTION_CONTRACT_MISMATCH';
  END IF;

  v_def := pg_get_functiondef(v_summary);
  IF position('operationalTargetCount' in v_def)=0
     OR position('operationalTargetMet' in v_def)=0
     OR position('uniqueRecipientCount' in v_def)=0 THEN
    RAISE EXCEPTION 'RUN730_SUMMARY_CONTRACT_MISMATCH';
  END IF;

  IF has_function_privilege('anon',v_record,'EXECUTE')
     OR has_function_privilege('authenticated',v_record,'EXECUTE')
     OR NOT has_function_privilege('service_role',v_record,'EXECUTE')
     OR has_function_privilege('anon',v_summary,'EXECUTE')
     OR has_function_privilege('authenticated',v_summary,'EXECUTE')
     OR NOT has_function_privilege('service_role',v_summary,'EXECUTE') THEN
    RAISE EXCEPTION 'RUN730_RPC_PRIVILEGE_BOUNDARY_FAILED';
  END IF;
END;
$$;
