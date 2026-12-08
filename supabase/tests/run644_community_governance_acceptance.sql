-- RUN644 catalog/ACL acceptance. Run after migration on a disposable database.
BEGIN;
DO $$
DECLARE fn regprocedure; fn_name text;
BEGIN
  FOREACH fn_name IN ARRAY ARRAY[
    'gh_community_moderation_inbox(text,text,integer)',
    'gh_community_announcement_mutate(text,text,text,text,text,text,text,boolean)',
    'gh_community_event_mutate(text,text,text,text)',
    'gh_community_resource_mutate(text,text,text,text)',
    'gh_community_announcement_create(text,text,text,text,text,boolean)',
    'gh_community_event_create(text,text,text,text,timestamptz,timestamptz,text,text,text)',
    'gh_community_event_rsvp(text,text,text)',
    'gh_community_resource_upsert(text,text,text,text,text,text,text,text,integer)',
    'gh_community_report_resolve(text,text,text,text,text)',
    'gh_community_member_remove(text,text,text,boolean)'
  ] LOOP
    fn := to_regprocedure('public.' || fn_name);
    IF fn IS NULL THEN RAISE EXCEPTION 'RUN644 function missing: %', fn_name; END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_proc p
      WHERE p.oid=fn AND p.prosecdef
        AND EXISTS (SELECT 1 FROM unnest(coalesce(p.proconfig,ARRAY[]::text[])) cfg WHERE cfg LIKE 'search_path=public%')
    ) THEN RAISE EXCEPTION 'RUN644 function security/search_path invalid: %', fn_name; END IF;
    IF has_function_privilege('anon',fn,'EXECUTE') OR has_function_privilege('authenticated',fn,'EXECUTE') THEN
      RAISE EXCEPTION 'RUN644 client execute unexpectedly granted: %', fn_name;
    END IF;
    IF NOT has_function_privilege('service_role',fn,'EXECUTE') THEN
      RAISE EXCEPTION 'RUN644 service_role execute missing: %', fn_name;
    END IF;
    IF fn_name IN (
      'gh_community_announcement_create(text,text,text,text,text,boolean)',
      'gh_community_event_create(text,text,text,text,timestamptz,timestamptz,text,text,text)',
      'gh_community_resource_upsert(text,text,text,text,text,text,text,text,integer)',
      'gh_community_report_resolve(text,text,text,text,text)',
      'gh_community_member_remove(text,text,text,boolean)'
    ) AND position('coalesce(' IN lower(pg_get_functiondef(fn)))=0 THEN
      RAISE EXCEPTION 'RUN644 NULL-safe role check missing: %', fn_name;
    END IF;
    IF fn_name='gh_community_event_rsvp(text,text,text)' AND position('IS DISTINCT FROM' IN upper(pg_get_functiondef(fn)))=0 THEN
      RAISE EXCEPTION 'RUN644 NULL-safe membership check missing: %', fn_name;
    END IF;
  END LOOP;
END $$;
ROLLBACK;
