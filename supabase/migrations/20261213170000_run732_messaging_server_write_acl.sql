-- RUN732: restore the minimum server-side write privileges required by the
-- durable DM creation and message-send paths. No client role receives access.
--
-- Evidence: Testnet Postgres logs on 2026-12-13 reported SQLSTATE 42501 for
-- INSERT ... ON CONFLICT against gh_conversations. The existing RUN518 grant
-- only restored SELECT on gh_conversations and gh_messages. The application
-- also inserts gh_messages directly after conversation creation.
--
-- RLS remains enabled with the existing deny-all client policies. All writes
-- continue to originate from the authenticated server messaging service.

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.gh_conversations') IS NULL THEN
    RAISE EXCEPTION 'RUN732 dependency missing: public.gh_conversations';
  END IF;
  IF to_regclass('public.gh_messages') IS NULL THEN
    RAISE EXCEPTION 'RUN732 dependency missing: public.gh_messages';
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.gh_conversations'::regclass) THEN
    RAISE EXCEPTION 'RUN732 refusing write grant: gh_conversations RLS is not enabled';
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.gh_messages'::regclass) THEN
    RAISE EXCEPTION 'RUN732 refusing write grant: gh_messages RLS is not enabled';
  END IF;
END;
$$;

-- Direct-conversation creation uses INSERT ... ON CONFLICT DO UPDATE, and
-- message send updates conversation activity metadata after durable insert.
GRANT INSERT, UPDATE ON TABLE public.gh_conversations TO service_role;

-- Message creation uses direct INSERT. Edit/delete/pin operations remain on
-- their existing membership-checking SECURITY DEFINER RPCs in production.
GRANT INSERT ON TABLE public.gh_messages TO service_role;

DO $$
BEGIN
  IF NOT has_table_privilege('service_role', 'public.gh_conversations', 'SELECT,INSERT,UPDATE') THEN
    RAISE EXCEPTION 'RUN732 verification failed: service_role conversation privileges incomplete';
  END IF;
  IF NOT has_table_privilege('service_role', 'public.gh_messages', 'SELECT,INSERT') THEN
    RAISE EXCEPTION 'RUN732 verification failed: service_role message privileges incomplete';
  END IF;
  IF has_table_privilege('anon', 'public.gh_conversations', 'INSERT,UPDATE')
     OR has_table_privilege('authenticated', 'public.gh_conversations', 'INSERT,UPDATE') THEN
    RAISE EXCEPTION 'RUN732 security regression: client conversation writes are granted';
  END IF;
  IF has_table_privilege('anon', 'public.gh_messages', 'INSERT')
     OR has_table_privilege('authenticated', 'public.gh_messages', 'INSERT') THEN
    RAISE EXCEPTION 'RUN732 security regression: client message inserts are granted';
  END IF;
END;
$$;

COMMIT;
