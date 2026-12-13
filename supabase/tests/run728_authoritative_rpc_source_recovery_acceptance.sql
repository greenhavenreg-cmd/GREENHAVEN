-- RUN728: run only against a disposable PostgreSQL 17 database after loading
-- the proposal. This test performs catalog assertions only; it does not write data.
DO $$
DECLARE
  call_oid regprocedure := to_regprocedure('public.gh_call_incoming_for_user(text)');
  discovery_oid regprocedure := to_regprocedure('public.gh_discovery_candidates(text,integer,timestamptz,text,text)');
  call_definer boolean;
  discovery_definer boolean;
  call_config text[];
  discovery_config text[];
BEGIN
  IF call_oid IS NULL OR discovery_oid IS NULL THEN
    RAISE EXCEPTION 'RUN728_RPC_MISSING';
  END IF;
  SELECT prosecdef, proconfig INTO call_definer, call_config FROM pg_proc WHERE oid=call_oid;
  SELECT prosecdef, proconfig INTO discovery_definer, discovery_config FROM pg_proc WHERE oid=discovery_oid;
  IF NOT call_definer OR NOT discovery_definer THEN RAISE EXCEPTION 'RUN728_SECURITY_DEFINER_REQUIRED'; END IF;
  IF NOT ('search_path=pg_catalog, public, pg_temp'=ANY(call_config))
     OR NOT ('search_path=pg_catalog, public, pg_temp'=ANY(discovery_config)) THEN
    RAISE EXCEPTION 'RUN728_FIXED_SEARCH_PATH_REQUIRED';
  END IF;
  IF has_function_privilege('anon',call_oid,'EXECUTE') OR has_function_privilege('authenticated',call_oid,'EXECUTE')
     OR NOT has_function_privilege('service_role',call_oid,'EXECUTE') THEN
    RAISE EXCEPTION 'RUN728_CALL_RPC_ACL_INVALID';
  END IF;
  IF has_function_privilege('anon',discovery_oid,'EXECUTE') OR has_function_privilege('authenticated',discovery_oid,'EXECUTE')
     OR NOT has_function_privilege('service_role',discovery_oid,'EXECUTE') THEN
    RAISE EXCEPTION 'RUN728_DISCOVERY_RPC_ACL_INVALID';
  END IF;
  IF to_regclass('public.gh_call_sessions') IS NULL OR to_regclass('public.gh_conversation_members') IS NULL
     OR to_regclass('public.ghc_user_blocks') IS NULL OR to_regclass('public.gh_user_profiles') IS NULL
     OR to_regclass('public.ghc_match_signals') IS NULL OR to_regclass('public.gh_user_mutes') IS NULL
     OR to_regclass('public.gh_follows') IS NULL OR to_regclass('public.ghc_connection_contexts') IS NULL
     OR to_regclass('public.ghc_connection_requests') IS NULL THEN
    RAISE EXCEPTION 'RUN728_DEPENDENCY_TABLE_MISSING';
  END IF;
END $$;
