-- RUN641 functional rehearsal for a disposable database AFTER the migration is applied.
-- All fixture rows are rolled back. Run as a privileged test operator; the application functions
-- remain service_role-only. Multi-session SKIP LOCKED races are covered by the separate runbook.
BEGIN;
DO $test$
DECLARE
  v_suffix text := replace(gen_random_uuid()::text,'-','');
  v_conversation text;
  v_actor_a text;
  v_actor_b text;
  v_schedule_id uuid;
  v_claim jsonb;
  v_claim_again jsonb;
  v_item jsonb;
  v_lease uuid;
  v_msg_id text;
  v_when timestamptz := now()+interval '2 minutes';
  v_result jsonb;
  v_count integer;
BEGIN
  v_conversation := 'run641_' || v_suffix;
  v_actor_a := 'run641_actor_a_' || v_suffix;
  v_actor_b := 'run641_actor_b_' || v_suffix;

  INSERT INTO public.gh_conversations(id,kind,title,created_by)
  VALUES(v_conversation,'group','RUN641 disposable test',v_actor_a);
  INSERT INTO public.gh_conversation_members(conversation_id,gh_user_id,role)
  VALUES(v_conversation,v_actor_a,'owner'),(v_conversation,v_actor_b,'member');

  v_result := public.gh_messaging_schedule_create(v_actor_a,v_conversation,'same-request','scheduled hello',v_when);
  IF v_result->>'ok' <> 'true' THEN RAISE EXCEPTION 'RUN641_CREATE_FAILED:%',v_result; END IF;
  v_schedule_id := (v_result->'schedule'->>'id')::uuid;

  v_result := public.gh_messaging_schedule_create(v_actor_a,v_conversation,'same-request','scheduled hello',v_when);
  IF v_result->>'ok' <> 'true' THEN RAISE EXCEPTION 'RUN641_IDEMPOTENT_REPLAY_FAILED:%',v_result; END IF;
  v_result := public.gh_messaging_schedule_create(v_actor_a,v_conversation,'same-request','changed payload',v_when);
  IF v_result->>'error' <> 'IDEMPOTENCY_CONFLICT' THEN RAISE EXCEPTION 'RUN641_IDEMPOTENCY_CONFLICT_NOT_ENFORCED:%',v_result; END IF;

  v_result := public.gh_messaging_schedule_list(v_actor_b,v_conversation);
  IF v_result->>'ok' <> 'true' OR jsonb_array_length(v_result->'items') <> 0 THEN
    RAISE EXCEPTION 'RUN641_SCHEDULE_OWNER_ISOLATION_FAILED:%',v_result;
  END IF;
  v_result := public.gh_messaging_schedule_cancel(v_actor_b,v_conversation,v_schedule_id);
  IF v_result->>'ok' <> 'false' THEN RAISE EXCEPTION 'RUN641_CROSS_ACTOR_CANCEL_NOT_DENIED:%',v_result; END IF;
  v_result := public.gh_messaging_schedule_cancel(v_actor_a,v_conversation,v_schedule_id);
  IF v_result->>'ok' <> 'true' THEN RAISE EXCEPTION 'RUN641_OWNER_CANCEL_FAILED:%',v_result; END IF;

  INSERT INTO public.gh_scheduled_messages(conversation_id,sender_id,client_request_id,body,scheduled_at)
  VALUES(v_conversation,v_actor_a,'claim-request','claim me',now()-interval '1 second')
  RETURNING id INTO v_schedule_id;
  v_claim := public.gh_messaging_schedule_claim(10);
  IF jsonb_array_length(v_claim->'items') <> 1 THEN RAISE EXCEPTION 'RUN641_CLAIM_COUNT_FAILED:%',v_claim; END IF;
  v_item := v_claim->'items'->0;
  v_lease := (v_item->>'leaseToken')::uuid;
  v_claim_again := public.gh_messaging_schedule_claim(10);
  IF jsonb_array_length(v_claim_again->'items') <> 0 THEN RAISE EXCEPTION 'RUN641_DUPLICATE_ACTIVE_LEASE:%',v_claim_again; END IF;
  v_result := public.gh_messaging_schedule_finish(v_schedule_id,gen_random_uuid(),'msg_stale_lease',NULL);
  IF v_result->>'error' <> 'LEASE_LOST' THEN RAISE EXCEPTION 'RUN641_STALE_LEASE_NOT_REJECTED:%',v_result; END IF;
  v_msg_id := 'msg_run641_' || v_suffix;
  v_result := public.gh_messaging_schedule_finish(v_schedule_id,v_lease,v_msg_id,NULL);
  IF v_result->>'status' <> 'sent' THEN RAISE EXCEPTION 'RUN641_LEASE_FINISH_FAILED:%',v_result; END IF;

  v_result := public.gh_messaging_expiry_set(v_actor_b,v_conversation,3600);
  IF v_result->>'error' <> 'ADMIN_REQUIRED' THEN RAISE EXCEPTION 'RUN641_GROUP_ADMIN_POLICY_NOT_ENFORCED:%',v_result; END IF;
  v_result := public.gh_messaging_expiry_set(v_actor_a,v_conversation,3600);
  IF v_result->>'ok' <> 'true' THEN RAISE EXCEPTION 'RUN641_EXPIRY_POLICY_SET_FAILED:%',v_result; END IF;
  INSERT INTO public.gh_messages(id,conversation_id,sender_id,body,status,expires_at,meta)
  VALUES(v_msg_id,v_conversation,v_actor_a,'must expire','sent',now()-interval '1 second','{"attachments":[{"url":"https://example.invalid/private-object"}]}'::jsonb);
  v_result := public.gh_messaging_expire_due(20);
  IF (v_result->>'expiredCount')::integer <> 1 THEN RAISE EXCEPTION 'RUN641_EXPIRY_BATCH_FAILED:%',v_result; END IF;
  SELECT count(*) INTO v_count FROM public.gh_messages
   WHERE id=v_msg_id AND body='' AND status='deleted' AND deleted_by='system:expiry'
     AND meta=jsonb_build_object('expired',true);
  IF v_count <> 1 THEN RAISE EXCEPTION 'RUN641_EXPIRY_REDACTION_FAILED'; END IF;

  RAISE NOTICE 'RUN641 transactional schedule/idempotency/actor/lease/expiry acceptance passed';
END;
$test$;
ROLLBACK;
