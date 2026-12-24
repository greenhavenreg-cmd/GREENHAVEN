-- RUN757: restore the missing server-side message INSERT grant on Testnet.
--
-- Testnet already has the RUN732 conversation INSERT/UPDATE grant through
-- 20261216033517_testnet_messaging_conversation_service_role_write_grants.sql.
-- The live privilege audit found service_role still cannot INSERT gh_messages.
-- Keep RLS enabled; do not grant UPDATE/DELETE or any client-role privileges.

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.gh_messages') IS NULL THEN
    RAISE EXCEPTION 'RUN757 dependency missing: public.gh_messages';
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.gh_messages'::regclass) THEN
    RAISE EXCEPTION 'RUN757 refusing grant: gh_messages RLS is not enabled';
  END IF;
  IF has_table_privilege('anon', 'public.gh_messages', 'INSERT')
     OR has_table_privilege('authenticated', 'public.gh_messages', 'INSERT') THEN
    RAISE EXCEPTION 'RUN757 security regression: client message INSERT is already granted';
  END IF;
END;
$$;

GRANT INSERT ON TABLE public.gh_messages TO service_role;

DO $$
BEGIN
  IF NOT has_table_privilege('service_role', 'public.gh_messages', 'SELECT,INSERT') THEN
    RAISE EXCEPTION 'RUN757 verification failed: service_role message INSERT is unavailable';
  END IF;
  IF has_table_privilege('anon', 'public.gh_messages', 'INSERT')
     OR has_table_privilege('authenticated', 'public.gh_messages', 'INSERT') THEN
    RAISE EXCEPTION 'RUN757 security regression: client message INSERT is granted';
  END IF;
END;
$$;

COMMIT;
