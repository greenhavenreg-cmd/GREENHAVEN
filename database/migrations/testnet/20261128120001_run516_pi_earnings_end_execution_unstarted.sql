-- RUN516 / operator-applied: let a payout request recover when its FIRST execution attempt failed
-- before Pi was ever asked to create a payment (SDK init, read-only incomplete-payment lookup,
-- another payment holding the shared A2U lane). Previously every failure marked the request
-- 'uncertain', which blocked retry and needed manual SQL reconciliation.
--
-- Safety: the function only resets a request when ALL of the following hold, otherwise it behaves
-- exactly like gh_pi_earnings_payout_end_execution(uncertain=true):
--   * the caller owns both the request lease and the shared A2U lane lease
--   * no provider payment id / txid / receipt / verification exists
--   * this was the first attempt (execution_attempts <= 1), so no earlier attempt is being hidden
-- The reservation is never released here; the request simply returns to 'reserved'.

CREATE OR REPLACE FUNCTION public.gh_pi_earnings_payout_end_execution_unstarted(
  p_request_id uuid, p_lease_token uuid, p_failure_code text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE
  lane public.gh_pi_a2u_sequence_lease%ROWTYPE;
  v public.gh_pi_earnings_payout_requests%ROWTYPE;
  v_reset boolean;
BEGIN
  SELECT * INTO lane FROM public.gh_pi_a2u_sequence_lease WHERE singleton_id=1 FOR UPDATE;
  IF NOT FOUND OR lane.lease_token IS DISTINCT FROM p_lease_token::text
     OR lane.payout_request_id IS DISTINCT FROM ('earnings:'||p_request_id::text) THEN
    RETURN jsonb_build_object('ok',false,'error','EXECUTION_LEASE_LOST');
  END IF;
  SELECT * INTO v FROM public.gh_pi_earnings_payout_requests WHERE id=p_request_id FOR UPDATE;
  IF NOT FOUND OR v.execution_lease_token IS DISTINCT FROM p_lease_token THEN
    RETURN jsonb_build_object('ok',false,'error','EXECUTION_LEASE_LOST');
  END IF;

  v_reset := v.status='processing'
    AND v.provider_payment_id IS NULL AND v.provider_txid IS NULL
    AND v.provider_receipt IS NULL AND v.provider_verified_at IS NULL
    AND COALESCE(v.execution_attempts,0) <= 1;

  IF v_reset THEN
    UPDATE public.gh_pi_earnings_payout_requests
       SET status='reserved', execution_started_at=NULL, execution_attempts=0,
           failure_code=left(COALESCE(p_failure_code,'PROVIDER_NOT_REACHED'),120),
           execution_lease_token=NULL, execution_lease_expires_at=NULL, updated_at=now()
     WHERE id=v.id;
  ELSE
    UPDATE public.gh_pi_earnings_payout_requests
       SET status='uncertain', failure_code=left(COALESCE(p_failure_code,'PROVIDER_OUTCOME_UNKNOWN'),120),
           execution_lease_token=NULL, execution_lease_expires_at=NULL, updated_at=now()
     WHERE id=v.id;
  END IF;

  UPDATE public.gh_pi_a2u_sequence_lease
     SET lease_token=NULL, payout_request_id=NULL, lease_expires_at=NULL, updated_at=now()
   WHERE singleton_id=1 AND lease_token=p_lease_token::text AND payout_request_id='earnings:'||p_request_id::text;
  RETURN jsonb_build_object('ok',true,'reservationRetained',true,'resetToReserved',v_reset);
END; $$;

REVOKE ALL ON FUNCTION public.gh_pi_earnings_payout_end_execution_unstarted(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_pi_earnings_payout_end_execution_unstarted(uuid,uuid,text) TO service_role;
COMMENT ON FUNCTION public.gh_pi_earnings_payout_end_execution_unstarted(uuid,uuid,text) IS
  'RUN516: ends a first execution attempt that failed before any Pi payment was created, returning the request to reserved so it can be retried. Never releases the reservation.';
