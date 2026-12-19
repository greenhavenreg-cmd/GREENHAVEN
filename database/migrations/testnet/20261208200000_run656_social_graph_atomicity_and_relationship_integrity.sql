-- RUN656: Discovery / Connect / Match relationship integrity.
-- REVIEW_REQUIRED. Apply only after RUN598 and RUN655 have been applied to a
-- disposable PostgreSQL database and the acceptance suite passes.
--
-- Pair serialization is shared by block, match-signal and connection RPCs.
-- This closes the TOCTOU window where a pending request could be accepted
-- while a concurrent block was being committed.

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.ghc_connection_requests') IS NULL
     OR to_regclass('public.ghc_connection_contexts') IS NULL
     OR to_regclass('public.ghc_user_blocks') IS NULL
     OR to_regclass('public.gh_follows') IS NULL
     OR to_regclass('public.ghc_match_signals') IS NULL
     OR to_regclass('public.gh_social_notifications') IS NULL
     OR to_regclass('public.gh_domain_outbox') IS NULL
     OR to_regprocedure('public.gh_outbox_enqueue(text,text,text,jsonb,text,integer)') IS NULL THEN
    RAISE EXCEPTION 'RUN656_REQUIRES_CONNECTION_MATCH_AND_RUN598_RUN655_SCHEMA';
  END IF;
END $$;

-- Narrow producer for connection lifecycle events. The existing RUN655 helper
-- remains unchanged and continues to own the original 13 event types.
CREATE OR REPLACE FUNCTION public.gh_connection_outbox_emit(
  p_event_type text,
  p_request_id uuid,
  p_recipient_id text,
  p_actor_id text
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE v_event_id uuid;
BEGIN
  IF p_event_type NOT IN ('connection.request.created','connection.request.accepted')
     OR p_request_id IS NULL
     OR nullif(btrim(p_recipient_id),'') IS NULL
     OR nullif(btrim(p_actor_id),'') IS NULL
     OR length(btrim(p_recipient_id)) > 256
     OR length(btrim(p_actor_id)) > 256
     OR p_recipient_id = p_actor_id THEN
    RETURN;
  END IF;

  v_event_id := public.gh_outbox_enqueue(
    'connection_request', p_request_id::text, p_event_type,
    jsonb_build_object(
      'recipientUserId', btrim(p_recipient_id),
      'actorUserId', btrim(p_actor_id),
      'requestId', p_request_id::text
    ),
    'connection-domain:' || p_event_type || ':' || p_request_id::text,
    12
  );
END;
$$;
REVOKE ALL ON FUNCTION public.gh_connection_outbox_emit(text,uuid,text,text) FROM PUBLIC, anon, authenticated, service_role;

-- Narrow worker-status read; direct SELECT on gh_domain_outbox remains revoked.
CREATE OR REPLACE FUNCTION public.gh_outbox_status(p_idempotency_key text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE v_row public.gh_domain_outbox;
BEGIN
  IF nullif(btrim(p_idempotency_key),'') IS NULL OR length(p_idempotency_key)>200 THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_IDEMPOTENCY_KEY');
  END IF;
  SELECT * INTO v_row FROM public.gh_domain_outbox
  WHERE idempotency_key=p_idempotency_key LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',true,'found',false); END IF;
  RETURN jsonb_build_object('ok',true,'found',true,'status',v_row.status,'lastErrorCode',v_row.last_error_code);
END;
$$;
REVOKE ALL ON FUNCTION public.gh_outbox_status(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_outbox_status(text) TO service_role;

-- Connection notifications are emitted by a guarded RPC, not the generic
-- notification endpoint. The RPC takes the same pair lock as block/request
-- mutations and inserts the notification in the same transaction as its check.
ALTER TABLE public.gh_social_notifications
  DROP CONSTRAINT IF EXISTS gh_social_notifications_notification_type_check;
ALTER TABLE public.gh_social_notifications
  ADD CONSTRAINT gh_social_notifications_notification_type_check
  CHECK (notification_type IN (
    'follow','post_created','post_like','post_comment','comment_reply',
    'curation','mention','share','reputation_level_up','system',
    'community_invite','community_join','connection'
  ));

CREATE OR REPLACE FUNCTION public.gh_connection_notification_create(
  p_request_id uuid,
  p_event_type text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_req public.ghc_connection_requests;
  v_pair_key text;
  v_actor text;
  v_recipient text;
  v_dedupe text;
  v_title text;
  v_body text;
  v_id text;
  v_existing text;
BEGIN
  IF p_request_id IS NULL OR p_event_type NOT IN ('connection.request.created','connection.request.accepted') THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_CONNECTION_EVENT');
  END IF;
  SELECT * INTO v_req FROM public.ghc_connection_requests WHERE id=p_request_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',true,'skipped',true,'reason','STALE_REQUEST'); END IF;

  v_pair_key := least(v_req.from_user_id,v_req.to_user_id) || ':' || greatest(v_req.from_user_id,v_req.to_user_id);
  PERFORM pg_advisory_xact_lock(hashtextextended(v_pair_key,0));
  SELECT * INTO v_req FROM public.ghc_connection_requests WHERE id=p_request_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',true,'skipped',true,'reason','STALE_REQUEST'); END IF;

  IF EXISTS (
    SELECT 1 FROM public.ghc_user_blocks b
    WHERE (b.blocker_id=v_req.from_user_id AND b.blocked_id=v_req.to_user_id)
       OR (b.blocker_id=v_req.to_user_id AND b.blocked_id=v_req.from_user_id)
  ) THEN
    RETURN jsonb_build_object('ok',true,'skipped',true,'reason','BLOCKED');
  END IF;

  IF p_event_type='connection.request.created' THEN
    IF v_req.status <> 'pending' THEN RETURN jsonb_build_object('ok',true,'skipped',true,'reason','SUPERSEDED'); END IF;
    v_actor := v_req.from_user_id;
    v_recipient := v_req.to_user_id;
    v_dedupe := 'connection_request:' || v_actor || ':' || v_recipient;
    v_title := 'Connection request';
    v_body := 'Someone sent you a connection request on GreenHaven.';
  ELSE
    IF v_req.status <> 'accepted' OR NOT EXISTS (
      SELECT 1 FROM public.ghc_connection_contexts c
      WHERE c.user_a=least(v_req.from_user_id,v_req.to_user_id)
        AND c.user_b=greatest(v_req.from_user_id,v_req.to_user_id)
        AND c.request_id=p_request_id
    ) THEN
      RETURN jsonb_build_object('ok',true,'skipped',true,'reason','SUPERSEDED');
    END IF;
    v_actor := v_req.to_user_id;
    v_recipient := v_req.from_user_id;
    v_dedupe := 'connection_accept:' || v_recipient || ':' || v_actor;
    v_title := 'Connection accepted';
    v_body := 'Your GreenHaven connection request was accepted.';
  END IF;

  SELECT id INTO v_existing FROM public.gh_social_notifications
  WHERE recipient_user_id=v_recipient AND dedupe_key=v_dedupe LIMIT 1;
  IF v_existing IS NOT NULL THEN
    RETURN jsonb_build_object('ok',true,'duplicate',true,'id',v_existing);
  END IF;

  v_id := 'snotif_' || replace(gen_random_uuid()::text,'-','');
  INSERT INTO public.gh_social_notifications(
    id,recipient_user_id,actor_user_id,notification_type,entity_type,entity_id,
    title,body,metadata,dedupe_key
  ) VALUES (
    v_id,v_recipient,v_actor,'connection','user',v_actor,
    v_title,v_body,
    jsonb_build_object('kind',CASE WHEN p_event_type='connection.request.created' THEN 'connection_request_created' ELSE 'connection_request_accepted' END,'requestId',p_request_id::text),
    v_dedupe
  ) ON CONFLICT (recipient_user_id,dedupe_key) DO NOTHING
  RETURNING id INTO v_id;
  IF v_id IS NULL THEN
    SELECT id INTO v_existing FROM public.gh_social_notifications
    WHERE recipient_user_id=v_recipient AND dedupe_key=v_dedupe LIMIT 1;
    RETURN jsonb_build_object('ok',true,'duplicate',true,'id',v_existing);
  END IF;
  RETURN jsonb_build_object('ok',true,'id',v_id,'duplicate',false);
END;
$$;
REVOKE ALL ON FUNCTION public.gh_connection_notification_create(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_connection_notification_create(uuid,text) TO service_role;

-- Connection request lifecycle producer. Trigger runs in the same transaction
-- as request status changes; notification creation later revalidates under the
-- same pair lock so a concurrent block or status transition suppresses stale mail.
CREATE OR REPLACE FUNCTION public.gh_outbox_on_connection_request()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'pending' THEN
    PERFORM public.gh_connection_outbox_emit(
      'connection.request.created', NEW.id, NEW.to_user_id, NEW.from_user_id
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.status = 'pending' AND NEW.status = 'accepted' THEN
    PERFORM public.gh_connection_outbox_emit(
      'connection.request.accepted', NEW.id, NEW.from_user_id, NEW.to_user_id
    );
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_run656_connection_request_outbox ON public.ghc_connection_requests;
CREATE TRIGGER trg_run656_connection_request_outbox
AFTER INSERT OR UPDATE OF status ON public.ghc_connection_requests
FOR EACH ROW EXECUTE FUNCTION public.gh_outbox_on_connection_request();
REVOKE ALL ON FUNCTION public.gh_outbox_on_connection_request() FROM PUBLIC, anon, authenticated, service_role;

-- Canonical connection request creation: lock pair, enforce block state,
-- reject already-connected pairs and validate intent payload at the DB edge.
CREATE OR REPLACE FUNCTION public.ghc_connection_request_upsert(
  p_from_user_id text,
  p_to_user_id text,
  p_intents jsonb DEFAULT '[]'::jsonb,
  p_note text DEFAULT NULL,
  p_source text DEFAULT NULL
)
RETURNS public.ghc_connection_requests
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_row public.ghc_connection_requests;
  v_pair_key text;
  v_intents jsonb := coalesce(p_intents, '[]'::jsonb);
BEGIN
  IF nullif(btrim(p_from_user_id),'') IS NULL
     OR nullif(btrim(p_to_user_id),'') IS NULL
     OR length(btrim(p_from_user_id)) > 160
     OR length(btrim(p_to_user_id)) > 160
     OR p_from_user_id = p_to_user_id THEN
    RAISE EXCEPTION 'INVALID_PAIR' USING ERRCODE='22023';
  END IF;
  IF jsonb_typeof(v_intents) <> 'array' OR jsonb_array_length(v_intents) > 20 THEN
    RAISE EXCEPTION 'INVALID_INTENTS' USING ERRCODE='22023';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_intents) AS item(value)
    WHERE jsonb_typeof(item.value) <> 'string'
       OR item.value #>> '{}' NOT IN ('friendship','dating','networking','professional','business','collaboration','communities','mentorship','learning','volunteering','events')
  ) THEN
    RAISE EXCEPTION 'INVALID_INTENTS' USING ERRCODE='22023';
  END IF;
  IF p_note IS NOT NULL AND length(p_note) > 500 THEN
    RAISE EXCEPTION 'INVALID_NOTE' USING ERRCODE='22023';
  END IF;
  IF p_source IS NOT NULL AND length(p_source) > 80 THEN
    RAISE EXCEPTION 'INVALID_SOURCE' USING ERRCODE='22023';
  END IF;

  v_pair_key := least(p_from_user_id,p_to_user_id) || ':' || greatest(p_from_user_id,p_to_user_id);
  PERFORM pg_advisory_xact_lock(hashtextextended(v_pair_key,0));

  IF EXISTS (
    SELECT 1 FROM public.ghc_user_blocks b
    WHERE (b.blocker_id=p_from_user_id AND b.blocked_id=p_to_user_id)
       OR (b.blocker_id=p_to_user_id AND b.blocked_id=p_from_user_id)
  ) THEN
    RAISE EXCEPTION 'RELATIONSHIP_BLOCKED' USING ERRCODE='42501';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.ghc_connection_contexts c
    WHERE c.user_a=least(p_from_user_id,p_to_user_id)
      AND c.user_b=greatest(p_from_user_id,p_to_user_id)
  ) THEN
    RAISE EXCEPTION 'ALREADY_CONNECTED' USING ERRCODE='23505';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.ghc_connection_requests r
    WHERE r.from_user_id=p_to_user_id AND r.to_user_id=p_from_user_id AND r.status='pending'
  ) THEN
    RAISE EXCEPTION 'INCOMING_REQUEST_EXISTS' USING ERRCODE='23505';
  END IF;

  PERFORM set_config('gh.actor_user_id',p_from_user_id,true);
  INSERT INTO public.ghc_connection_requests(from_user_id,to_user_id,status,intents,note,source)
  VALUES(p_from_user_id,p_to_user_id,'pending',v_intents,nullif(btrim(p_note),''),nullif(btrim(p_source),''))
  ON CONFLICT(from_user_id,to_user_id) WHERE status='pending'
  DO UPDATE SET intents=EXCLUDED.intents,
    note=coalesce(EXCLUDED.note,public.ghc_connection_requests.note),
    source=coalesce(EXCLUDED.source,public.ghc_connection_requests.source),
    updated_at=now()
  RETURNING * INTO v_row;
  RETURN v_row;
END;
$$;

-- Accept is idempotent for an already accepted request. It shares the exact
-- advisory pair lock with block and match-signal writes.
CREATE OR REPLACE FUNCTION public.ghc_connection_request_accept(
  p_actor_user_id text,
  p_from_user_id text
)
RETURNS public.ghc_connection_requests
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_req public.ghc_connection_requests;
  v_pair_key text;
BEGIN
  IF nullif(btrim(p_actor_user_id),'') IS NULL OR nullif(btrim(p_from_user_id),'') IS NULL
     OR p_actor_user_id=p_from_user_id OR length(p_actor_user_id)>160 OR length(p_from_user_id)>160 THEN
    RAISE EXCEPTION 'INVALID_PAIR' USING ERRCODE='22023';
  END IF;
  v_pair_key := least(p_actor_user_id,p_from_user_id) || ':' || greatest(p_actor_user_id,p_from_user_id);
  PERFORM pg_advisory_xact_lock(hashtextextended(v_pair_key,0));
  IF EXISTS (
    SELECT 1 FROM public.ghc_user_blocks b
    WHERE (b.blocker_id=p_actor_user_id AND b.blocked_id=p_from_user_id)
       OR (b.blocker_id=p_from_user_id AND b.blocked_id=p_actor_user_id)
  ) THEN
    RAISE EXCEPTION 'RELATIONSHIP_BLOCKED' USING ERRCODE='42501';
  END IF;

  SELECT * INTO v_req FROM public.ghc_connection_requests
  WHERE from_user_id=p_from_user_id AND to_user_id=p_actor_user_id AND status='pending'
  FOR UPDATE;
  IF NOT FOUND THEN
    SELECT * INTO v_req FROM public.ghc_connection_requests
    WHERE from_user_id=p_from_user_id AND to_user_id=p_actor_user_id AND status='accepted'
    ORDER BY updated_at DESC LIMIT 1;
    IF FOUND THEN RETURN v_req; END IF;
    RAISE EXCEPTION 'REQUEST_NOT_FOUND' USING ERRCODE='P0002';
  END IF;

  PERFORM set_config('gh.actor_user_id',p_actor_user_id,true);
  UPDATE public.ghc_connection_requests SET status='accepted',updated_at=now()
  WHERE id=v_req.id RETURNING * INTO v_req;
  INSERT INTO public.ghc_connection_contexts(user_a,user_b,intents,note,source,request_id)
  VALUES(least(p_actor_user_id,p_from_user_id),greatest(p_actor_user_id,p_from_user_id),v_req.intents,v_req.note,v_req.source,v_req.id)
  ON CONFLICT(user_a,user_b) DO UPDATE SET
    intents=EXCLUDED.intents,note=EXCLUDED.note,source=EXCLUDED.source,
    request_id=EXCLUDED.request_id,updated_at=now();
  RETURN v_req;
END;
$$;

-- Decline is safe to retry after the first successful transition.
CREATE OR REPLACE FUNCTION public.ghc_connection_request_decline(
  p_actor_user_id text,
  p_from_user_id text
)
RETURNS public.ghc_connection_requests
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE v_req public.ghc_connection_requests; v_pair_key text;
BEGIN
  IF nullif(btrim(p_actor_user_id),'') IS NULL OR nullif(btrim(p_from_user_id),'') IS NULL
     OR p_actor_user_id=p_from_user_id OR length(p_actor_user_id)>160 OR length(p_from_user_id)>160 THEN
    RAISE EXCEPTION 'INVALID_PAIR' USING ERRCODE='22023';
  END IF;
  v_pair_key := least(p_actor_user_id,p_from_user_id) || ':' || greatest(p_actor_user_id,p_from_user_id);
  PERFORM pg_advisory_xact_lock(hashtextextended(v_pair_key,0));
  UPDATE public.ghc_connection_requests SET status='declined',updated_at=now()
  WHERE from_user_id=p_from_user_id AND to_user_id=p_actor_user_id AND status='pending'
  RETURNING * INTO v_req;
  IF NOT FOUND THEN
    SELECT * INTO v_req FROM public.ghc_connection_requests
    WHERE from_user_id=p_from_user_id AND to_user_id=p_actor_user_id AND status='declined'
    ORDER BY updated_at DESC LIMIT 1;
    IF FOUND THEN RETURN v_req; END IF;
    RAISE EXCEPTION 'REQUEST_NOT_FOUND' USING ERRCODE='P0002';
  END IF;
  RETURN v_req;
END;
$$;

-- Block wins every race on the same pair. It cancels pending requests, removes
-- connection context, follows and match signals; unblocking never restores them.
CREATE OR REPLACE FUNCTION public.gh_block_set(
  p_blocker_id text,
  p_blocked_id text,
  p_block boolean
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE v_pair_key text; v_cancelled integer := 0; v_contexts integer := 0; v_cancelled_events integer := 0;
BEGIN
  IF nullif(btrim(p_blocker_id),'') IS NULL OR nullif(btrim(p_blocked_id),'') IS NULL
     OR length(btrim(p_blocker_id))>160 OR length(btrim(p_blocked_id))>160 THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_PAIR');
  END IF;
  IF p_blocker_id=p_blocked_id THEN
    RETURN jsonb_build_object('ok',false,'error','SELF');
  END IF;
  v_pair_key := least(p_blocker_id,p_blocked_id) || ':' || greatest(p_blocker_id,p_blocked_id);
  PERFORM pg_advisory_xact_lock(hashtextextended(v_pair_key,0));

  IF p_block IS NULL THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_BLOCK_STATE');
  END IF;

  IF p_block THEN
    INSERT INTO public.ghc_user_blocks(blocker_id,blocked_id)
    VALUES(p_blocker_id,p_blocked_id) ON CONFLICT DO NOTHING;
    DELETE FROM public.gh_follows
    WHERE (follower_id=p_blocker_id AND following_id=p_blocked_id)
       OR (follower_id=p_blocked_id AND following_id=p_blocker_id);
    DELETE FROM public.ghc_match_signals
    WHERE (from_user_id=p_blocker_id AND to_user_id=p_blocked_id)
       OR (from_user_id=p_blocked_id AND to_user_id=p_blocker_id);
    UPDATE public.ghc_connection_requests SET status='cancelled',updated_at=now()
    WHERE status='pending' AND ((from_user_id=p_blocker_id AND to_user_id=p_blocked_id)
       OR (from_user_id=p_blocked_id AND to_user_id=p_blocker_id));
    GET DIAGNOSTICS v_cancelled = ROW_COUNT;
    DELETE FROM public.ghc_connection_contexts
    WHERE user_a=least(p_blocker_id,p_blocked_id) AND user_b=greatest(p_blocker_id,p_blocked_id);
    GET DIAGNOSTICS v_contexts = ROW_COUNT;
    UPDATE public.gh_domain_outbox o
       SET status='dead',dead_at=now(),lease_token=NULL,lease_expires_at=NULL,
           last_error_code='RELATIONSHIP_BLOCKED'
     WHERE o.aggregate_type='connection_request'
       AND o.event_type IN ('connection.request.created','connection.request.accepted')
       AND o.status='pending'
       AND ((o.payload->>'actorUserId'=p_blocker_id AND o.payload->>'recipientUserId'=p_blocked_id)
         OR (o.payload->>'actorUserId'=p_blocked_id AND o.payload->>'recipientUserId'=p_blocker_id));
    GET DIAGNOSTICS v_cancelled_events = ROW_COUNT;
  ELSE
    DELETE FROM public.ghc_user_blocks WHERE blocker_id=p_blocker_id AND blocked_id=p_blocked_id;
  END IF;
  RETURN jsonb_build_object('ok',true,'blocked',p_block,'cancelledRequests',v_cancelled,'removedConnectionContexts',v_contexts,'cancelledConnectionEvents',v_cancelled_events);
END;
$$;

REVOKE ALL ON FUNCTION public.ghc_connection_request_upsert(text,text,jsonb,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ghc_connection_request_accept(text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ghc_connection_request_decline(text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gh_block_set(text,text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ghc_connection_request_upsert(text,text,jsonb,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.ghc_connection_request_accept(text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.ghc_connection_request_decline(text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_block_set(text,text,boolean) TO service_role;

COMMIT;

NOTIFY pgrst, 'reload schema';
