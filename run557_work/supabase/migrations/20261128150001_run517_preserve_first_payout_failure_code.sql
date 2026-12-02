-- RUN517 / operator-applied: keep the FIRST specific failure code on an uncertain payout request.
-- Blocked retries (the request is already locked for operator reconciliation) previously overwrote
-- failure_code with PI_UNCERTAIN_REQUEST_REQUIRES_OPERATOR_RECONCILIATION, erasing the stage that
-- actually failed (for example PI_CREATE_PAYMENT_USER_NOT_FOUND). Behaviour is otherwise identical to
-- gh_pi_earnings_payout_end_execution from 20261030010007.

CREATE OR REPLACE FUNCTION public.gh_pi_earnings_payout_end_execution(p_request_id uuid,p_lease_token uuid,p_uncertain boolean,p_failure_code text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE lane public.gh_pi_a2u_sequence_lease%ROWTYPE; v public.gh_pi_earnings_payout_requests%ROWTYPE;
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
  UPDATE public.gh_pi_earnings_payout_requests SET status=CASE WHEN p_uncertain THEN 'uncertain' ELSE status END,
    failure_code=CASE
      WHEN NOT p_uncertain THEN failure_code
      WHEN p_failure_code = 'PI_UNCERTAIN_REQUEST_REQUIRES_OPERATOR_RECONCILIATION'
           AND v.failure_code IS NOT NULL
           AND v.failure_code <> 'PI_UNCERTAIN_REQUEST_REQUIRES_OPERATOR_RECONCILIATION' THEN v.failure_code
      ELSE left(COALESCE(p_failure_code,'PROVIDER_OUTCOME_UNKNOWN'),120)
    END,
    execution_lease_token=NULL,execution_lease_expires_at=NULL,updated_at=now() WHERE id=v.id;
  UPDATE public.gh_pi_a2u_sequence_lease SET lease_token=NULL,payout_request_id=NULL,lease_expires_at=NULL,updated_at=now()
    WHERE singleton_id=1 AND lease_token=p_lease_token::text AND payout_request_id='earnings:'||p_request_id::text;
  RETURN jsonb_build_object('ok',true,'reservationRetained',true);
END; $$;

REVOKE ALL ON FUNCTION public.gh_pi_earnings_payout_end_execution(uuid,uuid,boolean,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_pi_earnings_payout_end_execution(uuid,uuid,boolean,text) TO service_role;
