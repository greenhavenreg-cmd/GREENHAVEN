-- RUN656 disposable PostgreSQL acceptance. Executes inside one transaction and
-- rolls all fixtures back. Run only after migrations through RUN656 are applied.
BEGIN;
DO $$
DECLARE
  v_a text := 'run656_fixture_user_a';
  v_b text := 'run656_fixture_user_b';
  v_req public.ghc_connection_requests%ROWTYPE;
  v_req2 public.ghc_connection_requests%ROWTYPE;
  v_count integer;
  v_pair text;
  v_notification jsonb;
BEGIN
  IF to_regprocedure('public.ghc_connection_request_upsert(text,text,jsonb,text,text)') IS NULL
     OR to_regprocedure('public.ghc_connection_request_accept(text,text)') IS NULL
     OR to_regprocedure('public.ghc_connection_request_decline(text,text)') IS NULL
     OR to_regprocedure('public.gh_block_set(text,text,boolean)') IS NULL
     OR to_regprocedure('public.gh_outbox_claim(integer,integer)') IS NULL THEN
    RAISE EXCEPTION 'RUN656_REQUIRED_RPC_MISSING';
  END IF;

  v_pair := least(v_a,v_b) || ':' || greatest(v_a,v_b);

  -- Pending request retries must return the same request and emit one event.
  v_req := public.ghc_connection_request_upsert(v_a,v_b,'["friendship","collaboration"]'::jsonb,'test note','discover');
  v_req2 := public.ghc_connection_request_upsert(v_a,v_b,'["friendship"]'::jsonb,'updated note','profile');
  IF v_req.id <> v_req2.id THEN RAISE EXCEPTION 'RUN656_PENDING_REQUEST_RETRY_CREATED_DUPLICATE'; END IF;
  SELECT count(*) INTO v_count FROM public.gh_domain_outbox
    WHERE event_type='connection.request.created' AND aggregate_id=v_req.id::text;
  IF v_count <> 1 THEN RAISE EXCEPTION 'RUN656_CONNECTION_CREATE_EVENT_NOT_EXACTLY_ONCE'; END IF;

  -- Acceptance creates one canonical context and one accepted event; retry is idempotent.
  v_req := public.ghc_connection_request_accept(v_b,v_a);
  v_req2 := public.ghc_connection_request_accept(v_b,v_a);
  IF v_req.id <> v_req2.id OR v_req2.status <> 'accepted' THEN
    RAISE EXCEPTION 'RUN656_ACCEPT_RETRY_NOT_IDEMPOTENT';
  END IF;
  SELECT count(*) INTO v_count FROM public.gh_domain_outbox
    WHERE event_type='connection.request.accepted' AND aggregate_id=v_req.id::text;
  IF v_count <> 1 THEN RAISE EXCEPTION 'RUN656_CONNECTION_ACCEPT_EVENT_NOT_EXACTLY_ONCE'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.ghc_connection_contexts WHERE user_a=least(v_a,v_b) AND user_b=greatest(v_a,v_b)) THEN
    RAISE EXCEPTION 'RUN656_ACCEPTED_CONTEXT_MISSING';
  END IF;
  v_notification := public.gh_connection_notification_create(v_req.id,'connection.request.accepted');
  IF v_notification->>'ok' <> 'true' OR v_notification->>'id' IS NULL THEN
    RAISE EXCEPTION 'RUN656_GUARDED_CONNECTION_NOTIFICATION_FAILED';
  END IF;

  -- Blocking an accepted connection removes graph context and match/follow edges.
  INSERT INTO public.gh_follows(follower_id,following_id) VALUES(v_a,v_b),(v_b,v_a) ON CONFLICT DO NOTHING;
  INSERT INTO public.ghc_match_signals(from_user_id,to_user_id,signal,updated_at)
    VALUES(v_a,v_b,'like',now()),(v_b,v_a,'superlike',now())
    ON CONFLICT(from_user_id,to_user_id) DO UPDATE SET signal=EXCLUDED.signal,updated_at=now();
  PERFORM public.gh_block_set(v_a,v_b,true);
  IF EXISTS (SELECT 1 FROM public.ghc_connection_contexts WHERE user_a=least(v_a,v_b) AND user_b=greatest(v_a,v_b)) THEN
    RAISE EXCEPTION 'RUN656_BLOCK_DID_NOT_REMOVE_CONNECTION_CONTEXT';
  END IF;
  IF EXISTS (SELECT 1 FROM public.gh_follows WHERE (follower_id=v_a AND following_id=v_b) OR (follower_id=v_b AND following_id=v_a)) THEN
    RAISE EXCEPTION 'RUN656_BLOCK_DID_NOT_REMOVE_FOLLOWS';
  END IF;
  IF EXISTS (SELECT 1 FROM public.ghc_match_signals WHERE (from_user_id=v_a AND to_user_id=v_b) OR (from_user_id=v_b AND to_user_id=v_a)) THEN
    RAISE EXCEPTION 'RUN656_BLOCK_DID_NOT_REMOVE_MATCH_SIGNALS';
  END IF;
  IF EXISTS (SELECT 1 FROM public.gh_domain_outbox WHERE aggregate_type='connection_request' AND event_type IN ('connection.request.created','connection.request.accepted') AND status IN ('pending','processing') AND ((payload->>'actorUserId'=v_a AND payload->>'recipientUserId'=v_b) OR (payload->>'actorUserId'=v_b AND payload->>'recipientUserId'=v_a))) THEN
    RAISE EXCEPTION 'RUN656_BLOCK_DID_NOT_CANCEL_CONNECTION_OUTBOX';
  END IF;
  v_notification := public.gh_connection_notification_create(v_req.id,'connection.request.accepted');
  IF v_notification->>'skipped' <> 'true' THEN
    RAISE EXCEPTION 'RUN656_BLOCKED_CONNECTION_NOTIFICATION_WAS_NOT_SUPPRESSED';
  END IF;

  -- A block prevents new requests. Expected exception is caught inside a subtransaction.
  BEGIN
    PERFORM public.ghc_connection_request_upsert(v_a,v_b,'[]'::jsonb,NULL,'discover');
    RAISE EXCEPTION 'RUN656_BLOCKED_REQUEST_WAS_ALLOWED';
  EXCEPTION WHEN insufficient_privilege THEN
    IF SQLERRM <> 'RELATIONSHIP_BLOCKED' THEN RAISE; END IF;
  END;

  -- Unblocking never resurrects prior requests, matches or connection context.
  PERFORM public.gh_block_set(v_a,v_b,false);
  IF EXISTS (SELECT 1 FROM public.ghc_connection_contexts WHERE user_a=least(v_a,v_b) AND user_b=greatest(v_a,v_b)) THEN
    RAISE EXCEPTION 'RUN656_UNBLOCK_RESURRECTED_CONNECTION';
  END IF;

  -- Fresh pending request can be declined repeatedly without changing outcome.
  v_req := public.ghc_connection_request_upsert(v_a,v_b,'["learning"]'::jsonb,NULL,'discover');
  v_req2 := public.ghc_connection_request_decline(v_b,v_a);
  IF v_req2.status <> 'declined' THEN RAISE EXCEPTION 'RUN656_DECLINE_TRANSITION_FAILED'; END IF;
  v_req := public.ghc_connection_request_decline(v_b,v_a);
  IF v_req.id <> v_req2.id OR v_req.status <> 'declined' THEN RAISE EXCEPTION 'RUN656_DECLINE_RETRY_NOT_IDEMPOTENT'; END IF;
END $$;
ROLLBACK;
