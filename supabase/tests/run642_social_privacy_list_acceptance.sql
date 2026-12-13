-- RUN642 disposable-PostgreSQL acceptance checks. Do not run against production.
DO $$
DECLARE
  v_function regprocedure;
BEGIN
  v_function := to_regprocedure('public.gh_social_block_list(text)');
  IF v_function IS NULL THEN RAISE EXCEPTION 'gh_social_block_list missing'; END IF;
  v_function := to_regprocedure('public.gh_social_restrict_list(text)');
  IF v_function IS NULL THEN RAISE EXCEPTION 'gh_social_restrict_list missing'; END IF;

  IF NOT has_function_privilege('service_role', 'public.gh_social_block_list(text)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'public.gh_social_restrict_list(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'service_role must execute both list RPCs';
  END IF;
  IF has_function_privilege('anon', 'public.gh_social_block_list(text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.gh_social_block_list(text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.gh_social_restrict_list(text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.gh_social_restrict_list(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'client roles must not execute privacy list RPCs';
  END IF;

  IF (SELECT prosecdef FROM pg_proc WHERE oid = 'public.gh_social_block_list(text)'::regprocedure) IS DISTINCT FROM true
     OR (SELECT prosecdef FROM pg_proc WHERE oid = 'public.gh_social_restrict_list(text)'::regprocedure) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'privacy list RPCs must be SECURITY DEFINER';
  END IF;
  IF has_table_privilege('anon', 'public.ghc_user_blocks', 'SELECT')
     OR has_table_privilege('authenticated', 'public.ghc_user_blocks', 'SELECT')
     OR has_table_privilege('anon', 'public.gh_user_restricts', 'SELECT')
     OR has_table_privilege('authenticated', 'public.gh_user_restricts', 'SELECT') THEN
    RAISE EXCEPTION 'block/restrict table client SELECT must remain revoked';
  END IF;
  IF (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.ghc_user_blocks'::regclass) IS DISTINCT FROM true
     OR (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.gh_user_restricts'::regclass) IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'block/restrict RLS must remain enabled';
  END IF;
END $$;
