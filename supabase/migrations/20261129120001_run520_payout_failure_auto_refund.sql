-- RUN520 / REVIEW_REQUIRED: refund Pi earnings payouts that failed before Pi created a payment, and
-- auto-resolve stale payout requests that can have no provider payment. Not applied by the delivering run.
--
-- 1) gh_pi_earnings_payout_release_failed_unstarted: right after RUN516 returns a request to 'reserved'
--    (first attempt, no provider id/txid/receipt, no lease), the route calls this to release the reservation
--    immediately through gh_earnings_release_reserve (same unique_ref as every other release path, so it is
--    idempotent and cannot release twice).
-- 2) gh_pi_earnings_payout_auto_resolve_stale: only never-started reserved requests (attempts = 0)
--    can be auto-released after the stale age. Once execution has begun, createPayment may have succeeded
--    before the provider ID was durably bound, so a missing database ID is not proof of no provider payment.
--    Any request that has entered execution (attempts > 0) but lacks a durable provider id is AMBIGUOUS:
--    createPayment may have succeeded before the database bind failed. Such requests are returned for
--    operator/provider reconciliation and are NEVER auto-released. Only never-started reserved requests
--    (attempts = 0) can be released by the stale resolver. Requests WITH a provider payment id are returned
--    for an authoritative Pi check by the scheduled route (release only if Pi confirms cancelled and no transaction).
-- Safety: service_role only. Ledger release is append-only and idempotent. Default is a dry run.

CREATE OR REPLACE FUNCTION public.gh_pi_earnings_payout_release_failed_unstarted(
  p_request_id uuid, p_user_id text, p_failure_code text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE
  v_user text := NULLIF(trim(COALESCE(p_user_id,'')),'');
  v public.gh_pi_earnings_payout_requests%ROWTYPE;
  v_rel jsonb;
BEGIN
  IF v_user IS NULL OR length(v_user) > 160 THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('pi_earnings_payout:'||v_user,0));
  SELECT * INTO v FROM public.gh_pi_earnings_payout_requests WHERE id=p_request_id AND user_id=v_user FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','REQUEST_NOT_FOUND'); END IF;
  IF v.status='released' THEN RETURN jsonb_build_object('ok',true,'duplicate',true,'status','released'); END IF;
  IF NOT (v.status='reserved' AND v.network='Pi Testnet'
          AND v.provider_payment_id IS NULL AND v.provider_txid IS NULL
          AND v.provider_receipt IS NULL AND v.provider_verified_at IS NULL
          AND v.execution_started_at IS NULL AND v.execution_lease_token IS NULL
          AND COALESCE(v.execution_attempts,0)=0) THEN
    RETURN jsonb_build_object('ok',false,'error','NOT_ELIGIBLE','status',v.status);
  END IF;
  v_rel := public.gh_earnings_release_reserve(v_user, v.gross_atomic,
    'pi_earnings_payout:release:'||v.id::text, v.id::text,
    'Automatic refund: payout failed before Pi created a payment');
  IF COALESCE((v_rel->>'ok')::boolean,false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Automatic refund failed for %: %', v.id, COALESCE(v_rel->>'error','UNKNOWN');
  END IF;
  UPDATE public.gh_pi_earnings_payout_requests
     SET status='released', failure_code=left('AUTO_REFUNDED_'||COALESCE(p_failure_code,'PROVIDER_NOT_REACHED'),120),
         updated_at=now()
   WHERE id=v.id;
  RETURN jsonb_build_object('ok',true,'status','released','reservationReleased',true,'grossAtomic',v.gross_atomic);
END; $$;

REVOKE ALL ON FUNCTION public.gh_pi_earnings_payout_release_failed_unstarted(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_pi_earnings_payout_release_failed_unstarted(uuid,text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.gh_pi_earnings_payout_auto_resolve_stale(
  p_user_id text DEFAULT NULL, p_max_age_hours integer DEFAULT 6,
  p_dry_run boolean DEFAULT true, p_limit integer DEFAULT 100
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE
  v_hours integer := LEAST(GREATEST(COALESCE(p_max_age_hours,6),2),24*30);
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit,100),1),500);
  v_cutoff timestamptz := now() - make_interval(hours => LEAST(GREATEST(COALESCE(p_max_age_hours,6),2),24*30));
  v_dry boolean := COALESCE(p_dry_run,true);
  v_user text := NULLIF(trim(COALESCE(p_user_id,'')),'');
  r record; v_res jsonb;
  v_released jsonb := '[]'::jsonb; v_failed jsonb := '[]'::jsonb; v_provider jsonb; v_review jsonb;
BEGIN
  FOR r IN
    SELECT * FROM public.gh_pi_earnings_payout_requests q
     WHERE q.network='Pi Testnet'
       AND (v_user IS NULL OR q.user_id=v_user)
       AND q.status='reserved' AND COALESCE(q.execution_attempts,0)=0
       AND q.provider_payment_id IS NULL AND q.provider_txid IS NULL
       AND q.provider_receipt IS NULL AND q.provider_verified_at IS NULL
       AND q.execution_started_at IS NULL AND q.execution_lease_token IS NULL
       AND q.updated_at < v_cutoff
       AND (q.execution_lease_expires_at IS NULL OR q.execution_lease_expires_at < now())
       AND NOT EXISTS (SELECT 1 FROM public.gh_pi_a2u_sequence_lease l
                        WHERE l.payout_request_id='earnings:'||q.id::text AND l.lease_expires_at > now())
     ORDER BY q.created_at LIMIT v_limit FOR UPDATE SKIP LOCKED
  LOOP
    IF v_dry THEN
      v_released := v_released || jsonb_build_array(jsonb_build_object('requestId',r.id,'userId',r.user_id,'grossAtomic',r.gross_atomic,'dryRun',true));
      CONTINUE;
    END IF;
    BEGIN
      PERFORM pg_advisory_xact_lock(hashtextextended('pi_earnings_payout:'||r.user_id,0));
      v_res := public.gh_earnings_release_reserve(r.user_id, r.gross_atomic,
        'pi_earnings_payout:release:'||r.id::text, r.id::text,
        'Automatic release: payout was never started and has no provider evidence after '||v_hours||'h');
      IF COALESCE((v_res->>'ok')::boolean,false) IS NOT TRUE THEN RAISE EXCEPTION '%', COALESCE(v_res->>'error','UNKNOWN'); END IF;
      UPDATE public.gh_pi_earnings_payout_requests
         SET status='released', failure_code='AUTO_RECONCILED_NEVER_STARTED',
             execution_lease_token=NULL, execution_lease_expires_at=NULL, updated_at=now()
       WHERE id=r.id;
      v_released := v_released || jsonb_build_array(jsonb_build_object('requestId',r.id,'userId',r.user_id,'grossAtomic',r.gross_atomic));
    EXCEPTION WHEN OTHERS THEN
      v_failed := v_failed || jsonb_build_array(jsonb_build_object('requestId',r.id,'error',left(SQLERRM,200)));
    END;
  END LOOP;

  -- Requests that entered execution but have no durable provider id are ambiguous: the Pi create may
  -- have succeeded before the DB bind failed. Never release these from absence of a database id.
  SELECT COALESCE(jsonb_agg(jsonb_build_object('requestId',id,'userId',user_id,'status',status,
           'grossAtomic',gross_atomic,'failureCode',failure_code,'executionAttempts',execution_attempts)), '[]'::jsonb)
    INTO v_review
    FROM (SELECT q.* FROM public.gh_pi_earnings_payout_requests q
           WHERE q.network='Pi Testnet' AND (v_user IS NULL OR q.user_id=v_user)
             AND (q.status IN ('processing','uncertain') OR (q.status='reserved' AND COALESCE(q.execution_attempts,0)>0))
             AND q.provider_payment_id IS NULL AND q.provider_txid IS NULL
             AND q.provider_receipt IS NULL AND q.provider_verified_at IS NULL
             AND q.updated_at < v_cutoff
             AND (q.execution_lease_expires_at IS NULL OR q.execution_lease_expires_at < now())
             AND NOT EXISTS (SELECT 1 FROM public.gh_pi_a2u_sequence_lease l
                              WHERE l.payout_request_id='earnings:'||q.id::text AND l.lease_expires_at > now())
           ORDER BY q.created_at LIMIT 50) h;

  -- Requests that DO have a provider payment id: never released here; the scheduled route checks Pi.
  SELECT COALESCE(jsonb_agg(jsonb_build_object('requestId',id,'userId',user_id,'status',status,
           'providerPaymentId',provider_payment_id,'grossAtomic',gross_atomic)),'[]'::jsonb)
    INTO v_provider
    FROM (SELECT * FROM public.gh_pi_earnings_payout_requests
           WHERE network='Pi Testnet' AND (v_user IS NULL OR user_id=v_user)
             AND status IN ('reserved','processing','uncertain')
             AND provider_payment_id IS NOT NULL AND provider_txid IS NULL
             AND updated_at < v_cutoff
             AND (execution_lease_expires_at IS NULL OR execution_lease_expires_at < now())
           ORDER BY created_at LIMIT 50) h;

  RETURN jsonb_build_object('ok',true,'dryRun',v_dry,'maxAgeHours',v_hours,'released',v_released,
    'failed',v_failed,'needsOperatorReview',v_review,'needsProviderCheck',v_provider);
END; $$;

REVOKE ALL ON FUNCTION public.gh_pi_earnings_payout_auto_resolve_stale(text,integer,boolean,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_pi_earnings_payout_auto_resolve_stale(text,integer,boolean,integer) TO service_role;
