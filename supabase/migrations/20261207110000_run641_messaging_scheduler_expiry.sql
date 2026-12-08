-- RUN641: durable scheduled delivery and message-expiry lifecycle.
-- REVIEW_REQUIRED: additive candidate only; rehearse on disposable PostgreSQL and reconcile target history before application.
-- Scheduled delivery reuses the canonical server append path at execution time so current membership,
-- block/privacy policy, idempotency, receipts and notification fan-out are revalidated.
-- Expiry redacts message content/attachment references. Storage-object deletion requires a separately
-- configured storage lifecycle worker and is NOT claimed by this migration.

BEGIN;

ALTER TABLE public.gh_messages
  ADD COLUMN IF NOT EXISTS expires_at timestamptz;
CREATE INDEX IF NOT EXISTS idx_gh_messages_expiry_due
  ON public.gh_messages (expires_at, id)
  WHERE expires_at IS NOT NULL AND deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS public.gh_messaging_expiry_policies (
  conversation_id text PRIMARY KEY REFERENCES public.gh_conversations(id) ON DELETE CASCADE,
  retention_seconds integer NOT NULL CHECK (retention_seconds BETWEEN 3600 AND 2592000),
  set_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gh_messaging_expiry_actor_nonempty CHECK (length(trim(set_by)) BETWEEN 1 AND 180)
);
ALTER TABLE public.gh_messaging_expiry_policies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gh_messaging_expiry_policies_no_client ON public.gh_messaging_expiry_policies;
CREATE POLICY gh_messaging_expiry_policies_no_client ON public.gh_messaging_expiry_policies
  FOR ALL USING (false) WITH CHECK (false);
REVOKE ALL ON public.gh_messaging_expiry_policies FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gh_messaging_expiry_policies TO service_role;

CREATE TABLE IF NOT EXISTS public.gh_scheduled_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id text NOT NULL REFERENCES public.gh_conversations(id) ON DELETE CASCADE,
  sender_id text NOT NULL,
  client_request_id text NOT NULL,
  body text NOT NULL,
  scheduled_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','sent','failed','cancelled')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 8),
  lease_token uuid,
  lease_expires_at timestamptz,
  delivered_message_id text,
  last_error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz,
  CONSTRAINT gh_scheduled_messages_body_len CHECK (char_length(body) BETWEEN 1 AND 8000),
  CONSTRAINT gh_scheduled_messages_actor_nonempty CHECK (length(trim(sender_id)) BETWEEN 1 AND 180),
  CONSTRAINT gh_scheduled_messages_request_id CHECK (length(trim(client_request_id)) BETWEEN 1 AND 80),
  CONSTRAINT gh_scheduled_messages_lease_consistency CHECK ((status = 'processing' AND lease_token IS NOT NULL AND lease_expires_at IS NOT NULL) OR (status <> 'processing' AND lease_token IS NULL AND lease_expires_at IS NULL)),
  CONSTRAINT gh_scheduled_messages_delivery_consistency CHECK ((status = 'sent') = (delivered_message_id IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_gh_scheduled_messages_request
  ON public.gh_scheduled_messages (conversation_id, sender_id, client_request_id);
CREATE INDEX IF NOT EXISTS idx_gh_scheduled_messages_due
  ON public.gh_scheduled_messages (scheduled_at, created_at)
  WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_gh_scheduled_messages_lease
  ON public.gh_scheduled_messages (lease_expires_at)
  WHERE status = 'processing';
ALTER TABLE public.gh_scheduled_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS gh_scheduled_messages_no_client ON public.gh_scheduled_messages;
CREATE POLICY gh_scheduled_messages_no_client ON public.gh_scheduled_messages
  FOR ALL USING (false) WITH CHECK (false);
REVOKE ALL ON public.gh_scheduled_messages FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gh_scheduled_messages TO service_role;

CREATE OR REPLACE FUNCTION public.gh_messaging_schedule_create(
  p_actor_id text, p_conversation_id text, p_client_request_id text,
  p_body text, p_scheduled_at timestamptz
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','pg_temp'
AS $function$
DECLARE v_row public.gh_scheduled_messages%ROWTYPE;
BEGIN
  IF p_actor_id IS NULL OR length(trim(p_actor_id)) NOT BETWEEN 1 AND 180
     OR p_conversation_id IS NULL OR length(trim(p_conversation_id)) NOT BETWEEN 1 AND 180
     OR p_client_request_id IS NULL OR length(trim(p_client_request_id)) NOT BETWEEN 1 AND 80
     OR p_body IS NULL OR length(trim(p_body)) NOT BETWEEN 1 AND 8000
     OR p_scheduled_at IS NULL OR p_scheduled_at < now() + interval '1 minute'
     OR p_scheduled_at > now() + interval '30 days' THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_SCHEDULE');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.gh_conversation_members m
    WHERE m.conversation_id=p_conversation_id AND m.gh_user_id=p_actor_id AND m.left_at IS NULL
  ) THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  INSERT INTO public.gh_scheduled_messages(conversation_id,sender_id,client_request_id,body,scheduled_at)
  VALUES(p_conversation_id,p_actor_id,p_client_request_id,trim(p_body),p_scheduled_at)
  ON CONFLICT(conversation_id,sender_id,client_request_id) DO NOTHING;
  SELECT * INTO v_row FROM public.gh_scheduled_messages
   WHERE conversation_id=p_conversation_id AND sender_id=p_actor_id AND client_request_id=p_client_request_id;
  IF v_row.body IS DISTINCT FROM trim(p_body) OR v_row.scheduled_at IS DISTINCT FROM p_scheduled_at THEN
    RETURN jsonb_build_object('ok',false,'error','IDEMPOTENCY_CONFLICT');
  END IF;
  RETURN jsonb_build_object('ok',true,'schedule',jsonb_build_object(
    'id',v_row.id,'conversationId',v_row.conversation_id,'body',v_row.body,
    'scheduledAt',v_row.scheduled_at,'status',v_row.status,'createdAt',v_row.created_at));
END;
$function$;

CREATE OR REPLACE FUNCTION public.gh_messaging_schedule_list(p_actor_id text,p_conversation_id text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','pg_temp'
AS $function$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.gh_conversation_members WHERE conversation_id=p_conversation_id AND gh_user_id=p_actor_id AND left_at IS NULL) THEN
    RETURN jsonb_build_object('ok',false,'error','FORBIDDEN');
  END IF;
  RETURN jsonb_build_object('ok',true,'items',COALESCE((
    SELECT jsonb_agg(jsonb_build_object('id',id,'body',body,'scheduledAt',scheduled_at,'status',status,'createdAt',created_at) ORDER BY scheduled_at)
    FROM public.gh_scheduled_messages WHERE conversation_id=p_conversation_id AND sender_id=p_actor_id AND status IN ('pending','processing')
  ),'[]'::jsonb));
END;
$function$;

CREATE OR REPLACE FUNCTION public.gh_messaging_schedule_cancel(p_actor_id text,p_conversation_id text,p_schedule_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','pg_temp'
AS $function$
DECLARE v_count integer;
BEGIN
  UPDATE public.gh_scheduled_messages SET status='cancelled',cancelled_at=now(),updated_at=now(),lease_token=NULL,lease_expires_at=NULL
   WHERE id=p_schedule_id AND conversation_id=p_conversation_id AND sender_id=p_actor_id AND status='pending';
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count=1 THEN RETURN jsonb_build_object('ok',true,'cancelled',true); END IF;
  IF EXISTS(SELECT 1 FROM public.gh_scheduled_messages WHERE id=p_schedule_id AND conversation_id=p_conversation_id AND sender_id=p_actor_id AND status='cancelled') THEN
    RETURN jsonb_build_object('ok',true,'cancelled',true,'idempotent',true);
  END IF;
  RETURN jsonb_build_object('ok',false,'error','NOT_CANCELLABLE');
END;
$function$;

CREATE OR REPLACE FUNCTION public.gh_messaging_schedule_claim(p_batch_size integer DEFAULT 20)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','pg_temp'
AS $function$
DECLARE v_items jsonb;
BEGIN
  WITH candidates AS (
    SELECT id FROM public.gh_scheduled_messages
     WHERE (status='pending' AND scheduled_at<=now())
        OR (status='processing' AND lease_expires_at<=now())
     ORDER BY scheduled_at,created_at
     FOR UPDATE SKIP LOCKED LIMIT LEAST(GREATEST(COALESCE(p_batch_size,20),1),50)
  ), claimed AS (
    UPDATE public.gh_scheduled_messages s
       SET status='processing',lease_token=gen_random_uuid(),lease_expires_at=now()+interval '2 minutes',
           attempts=LEAST(s.attempts+1,8),updated_at=now()
      FROM candidates c WHERE s.id=c.id
    RETURNING s.id,s.conversation_id,s.sender_id,s.body,s.client_request_id,s.lease_token,s.attempts
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object('id',id,'conversationId',conversation_id,'senderId',sender_id,
    'body',body,'clientRequestId',client_request_id,'leaseToken',lease_token,'attempts',attempts)),'[]'::jsonb)
    INTO v_items FROM claimed;
  RETURN jsonb_build_object('ok',true,'items',v_items);
END;
$function$;

CREATE OR REPLACE FUNCTION public.gh_messaging_schedule_finish(
  p_schedule_id uuid,p_lease_token uuid,p_message_id text DEFAULT NULL,p_error_code text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','pg_temp'
AS $function$
DECLARE v public.gh_scheduled_messages%ROWTYPE;
BEGIN
  SELECT * INTO v FROM public.gh_scheduled_messages WHERE id=p_schedule_id FOR UPDATE;
  IF NOT FOUND OR v.status<>'processing' OR v.lease_token IS DISTINCT FROM p_lease_token OR v.lease_expires_at<=now() THEN
    RETURN jsonb_build_object('ok',false,'error','LEASE_LOST');
  END IF;
  IF p_message_id IS NOT NULL AND length(trim(p_message_id)) BETWEEN 1 AND 180 THEN
    UPDATE public.gh_scheduled_messages SET status='sent',delivered_message_id=p_message_id,
      lease_token=NULL,lease_expires_at=NULL,last_error_code=NULL,updated_at=now() WHERE id=p_schedule_id;
    RETURN jsonb_build_object('ok',true,'status','sent');
  END IF;
  IF v.attempts>=8 THEN
    UPDATE public.gh_scheduled_messages SET status='failed',lease_token=NULL,lease_expires_at=NULL,
      last_error_code=left(coalesce(nullif(p_error_code,''),'DELIVERY_FAILED'),80),updated_at=now() WHERE id=p_schedule_id;
    RETURN jsonb_build_object('ok',true,'status','failed');
  END IF;
  UPDATE public.gh_scheduled_messages SET status='pending',lease_token=NULL,lease_expires_at=NULL,
    scheduled_at=now()+make_interval(secs=>LEAST(3600,15*(2^LEAST(v.attempts,7))::integer)),
    last_error_code=left(coalesce(nullif(p_error_code,''),'DELIVERY_RETRY'),80),updated_at=now() WHERE id=p_schedule_id;
  RETURN jsonb_build_object('ok',true,'status','pending');
END;
$function$;

CREATE OR REPLACE FUNCTION public.gh_messaging_expiry_set(p_actor_id text,p_conversation_id text,p_retention_seconds integer)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','pg_temp'
AS $function$
DECLARE v_role text;
BEGIN
  SELECT role INTO v_role FROM public.gh_conversation_members
   WHERE conversation_id=p_conversation_id AND gh_user_id=p_actor_id AND left_at IS NULL;
  IF v_role IS NULL THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  IF p_retention_seconds IS NULL THEN
    IF v_role NOT IN ('owner','admin') AND EXISTS(SELECT 1 FROM public.gh_conversations WHERE id=p_conversation_id AND kind<>'direct') THEN
      RETURN jsonb_build_object('ok',false,'error','ADMIN_REQUIRED');
    END IF;
    DELETE FROM public.gh_messaging_expiry_policies WHERE conversation_id=p_conversation_id;
    RETURN jsonb_build_object('ok',true,'enabled',false);
  END IF;
  IF p_retention_seconds NOT BETWEEN 3600 AND 2592000 THEN RETURN jsonb_build_object('ok',false,'error','INVALID_RETENTION'); END IF;
  IF v_role NOT IN ('owner','admin') AND EXISTS(SELECT 1 FROM public.gh_conversations WHERE id=p_conversation_id AND kind<>'direct') THEN
    RETURN jsonb_build_object('ok',false,'error','ADMIN_REQUIRED');
  END IF;
  INSERT INTO public.gh_messaging_expiry_policies(conversation_id,retention_seconds,set_by)
  VALUES(p_conversation_id,p_retention_seconds,p_actor_id)
  ON CONFLICT(conversation_id) DO UPDATE SET retention_seconds=excluded.retention_seconds,set_by=excluded.set_by,updated_at=now();
  RETURN jsonb_build_object('ok',true,'enabled',true,'retentionSeconds',p_retention_seconds);
END;
$function$;

CREATE OR REPLACE FUNCTION public.gh_messaging_expiry_get(p_actor_id text,p_conversation_id text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','pg_temp'
AS $function$
DECLARE v_seconds integer;
BEGIN
  IF NOT EXISTS(SELECT 1 FROM public.gh_conversation_members WHERE conversation_id=p_conversation_id AND gh_user_id=p_actor_id AND left_at IS NULL) THEN
    RETURN jsonb_build_object('ok',false,'error','FORBIDDEN');
  END IF;
  SELECT retention_seconds INTO v_seconds FROM public.gh_messaging_expiry_policies WHERE conversation_id=p_conversation_id;
  RETURN jsonb_build_object('ok',true,'enabled',v_seconds IS NOT NULL,'retentionSeconds',v_seconds);
END;
$function$;

CREATE OR REPLACE FUNCTION public.gh_messaging_expire_due(p_batch_size integer DEFAULT 200)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','pg_temp'
AS $function$
DECLARE v_count integer;
BEGIN
  WITH due AS (
    SELECT id FROM public.gh_messages
     WHERE expires_at IS NOT NULL AND expires_at<=now() AND deleted_at IS NULL
     ORDER BY expires_at,id FOR UPDATE SKIP LOCKED
     LIMIT LEAST(GREATEST(COALESCE(p_batch_size,200),1),1000)
  )
  UPDATE public.gh_messages m SET body='',status='deleted',deleted_at=now(),deleted_by='system:expiry',
    meta=jsonb_build_object('expired',true),edited_at=COALESCE(m.edited_at,now())
   FROM due WHERE m.id=due.id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN jsonb_build_object('ok',true,'expiredCount',v_count);
END;
$function$;

REVOKE ALL ON FUNCTION public.gh_messaging_schedule_create(text,text,text,text,timestamptz) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_messaging_schedule_list(text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_messaging_schedule_cancel(text,text,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_messaging_schedule_claim(integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_messaging_schedule_finish(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_messaging_expiry_set(text,text,integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_messaging_expiry_get(text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_messaging_expire_due(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_messaging_schedule_create(text,text,text,text,timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_messaging_schedule_list(text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_messaging_schedule_cancel(text,text,uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_messaging_schedule_claim(integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_messaging_schedule_finish(uuid,uuid,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_messaging_expiry_set(text,text,integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_messaging_expiry_get(text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_messaging_expire_due(integer) TO service_role;

COMMENT ON TABLE public.gh_scheduled_messages IS 'Service-role-only durable schedule queue. Worker revalidates live conversation authorization and privacy by using canonical appendMessage before marking sent.';
COMMENT ON TABLE public.gh_messaging_expiry_policies IS 'Conversation-level expiry policy for messages created after the policy is set. Expiry redacts DB content and attachment references; object-store deletion is a separate lifecycle responsibility.';

COMMIT;
