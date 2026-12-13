-- RUN641 post-migration security contract. Run only on a disposable database after applying
-- 20261207110000_run641_messaging_scheduler_expiry.sql. No fixture rows are created.
DO $test$
DECLARE v_name text; v_proc regprocedure;
BEGIN
  IF to_regclass('public.gh_scheduled_messages') IS NULL THEN RAISE EXCEPTION 'RUN641_MISSING_SCHEDULE_TABLE'; END IF;
  IF to_regclass('public.gh_messaging_expiry_policies') IS NULL THEN RAISE EXCEPTION 'RUN641_MISSING_EXPIRY_POLICY_TABLE'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid='public.gh_messages'::regclass AND attname='expires_at' AND NOT attisdropped) THEN
    RAISE EXCEPTION 'RUN641_MISSING_MESSAGE_EXPIRES_AT';
  END IF;
  FOREACH v_name IN ARRAY ARRAY['gh_scheduled_messages','gh_messaging_expiry_policies'] LOOP
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid=to_regclass('public.'||v_name)) THEN
      RAISE EXCEPTION 'RUN641_RLS_DISABLED:%',v_name;
    END IF;
    IF has_table_privilege('anon','public.'||v_name,'SELECT') OR has_table_privilege('authenticated','public.'||v_name,'SELECT') THEN
      RAISE EXCEPTION 'RUN641_CLIENT_TABLE_READ_GRANTED:%',v_name;
    END IF;
    IF NOT has_table_privilege('service_role','public.'||v_name,'SELECT') THEN
      RAISE EXCEPTION 'RUN641_SERVICE_ROLE_READ_MISSING:%',v_name;
    END IF;
  END LOOP;
  FOREACH v_proc IN ARRAY ARRAY[
    'public.gh_messaging_schedule_create(text,text,text,text,timestamp with time zone)'::regprocedure,
    'public.gh_messaging_schedule_list(text,text)'::regprocedure,
    'public.gh_messaging_schedule_cancel(text,text,uuid)'::regprocedure,
    'public.gh_messaging_schedule_claim(integer)'::regprocedure,
    'public.gh_messaging_schedule_finish(uuid,uuid,text,text)'::regprocedure,
    'public.gh_messaging_expiry_set(text,text,integer)'::regprocedure,
    'public.gh_messaging_expiry_get(text,text)'::regprocedure,
    'public.gh_messaging_expire_due(integer)'::regprocedure
  ] LOOP
    IF has_function_privilege('anon',v_proc,'EXECUTE') OR has_function_privilege('authenticated',v_proc,'EXECUTE') THEN
      RAISE EXCEPTION 'RUN641_CLIENT_RPC_EXECUTE_GRANTED:%',v_proc;
    END IF;
    IF NOT has_function_privilege('service_role',v_proc,'EXECUTE') THEN
      RAISE EXCEPTION 'RUN641_SERVICE_ROLE_RPC_EXECUTE_MISSING:%',v_proc;
    END IF;
  END LOOP;
  RAISE NOTICE 'RUN641 schema, RLS and RPC ACL acceptance passed';
END;
$test$;
