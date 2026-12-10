-- RUN645 read-only catalog/ACL acceptance. Execute only after reviewed migration application.
DO $$
DECLARE
  v_fn oid := 'public.ghc_referral_attribute(text,text)'::regprocedure;
  v_def text;
BEGIN
  SELECT pg_get_functiondef(v_fn) INTO v_def;
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE oid=v_fn AND prosecdef) THEN
    RAISE EXCEPTION 'RUN645 referral attribution must remain SECURITY DEFINER';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE oid=v_fn AND proconfig @> ARRAY['search_path=pg_catalog, public']) THEN
    RAISE EXCEPTION 'RUN645 referral attribution search_path is not pinned';
  END IF;
  IF has_function_privilege('anon',v_fn,'EXECUTE') OR has_function_privilege('authenticated',v_fn,'EXECUTE') THEN
    RAISE EXCEPTION 'RUN645 referral attribution is executable by client roles';
  END IF;
  IF NOT has_function_privilege('service_role',v_fn,'EXECUTE') THEN
    RAISE EXCEPTION 'RUN645 referral attribution is not executable by service_role';
  END IF;
  IF position('pg_advisory_xact_lock' in v_def)=0
     OR position('ALREADY_ATTRIBUTED' in v_def)=0
     OR position('SELF_REFERRAL' in v_def)=0
     OR position('disabled_at IS NULL' in v_def)=0 THEN
    RAISE EXCEPTION 'RUN645 referral attribution function body is missing a required integrity guard';
  END IF;
END $$;
