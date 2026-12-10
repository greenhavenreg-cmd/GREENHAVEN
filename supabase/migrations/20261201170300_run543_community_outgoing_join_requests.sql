-- RUN543: authenticated-server-only read and cancellation for a user's own
-- pending Community join requests. This does not grant Chat membership.

CREATE OR REPLACE FUNCTION public.gh_community_join_requests_list(
  p_user_id text,
  p_limit integer DEFAULT 50
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid text := nullif(trim(p_user_id), '');
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
  v_rows jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'USER_REQUIRED', 'requests', '[]'::jsonb);
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(q)::jsonb ORDER BY q."requestedAt" DESC), '[]'::jsonb)
    INTO v_rows
  FROM (
    SELECT
      cm.community_id AS "communityId",
      c.name AS "communityName",
      c.description AS "description",
      c.category AS "category",
      c.privacy AS "privacy",
      (extract(epoch FROM cm.joined_at) * 1000)::bigint AS "requestedAt",
      cm.status AS "status"
    FROM public.gh_community_members cm
    JOIN public.gh_communities c ON c.id = cm.community_id
    WHERE cm.gh_user_id = v_uid
      AND cm.status = 'pending'
      AND c.deleted_at IS NULL
    ORDER BY cm.joined_at DESC
    LIMIT v_limit
  ) q;

  RETURN jsonb_build_object('ok', true, 'requests', v_rows);
END;
$$;

CREATE OR REPLACE FUNCTION public.gh_community_join_request_cancel(
  p_community_id text,
  p_user_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status text;
BEGIN
  IF nullif(trim(p_community_id), '') IS NULL OR nullif(trim(p_user_id), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID');
  END IF;

  UPDATE public.gh_community_members
     SET status = 'left'
   WHERE community_id = trim(p_community_id)
     AND gh_user_id = trim(p_user_id)
     AND status = 'pending'
  RETURNING status INTO v_status;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NO_PENDING_REQUEST');
  END IF;

  RETURN jsonb_build_object('ok', true, 'status', v_status);
END;
$$;

REVOKE ALL ON FUNCTION public.gh_community_join_requests_list(text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gh_community_join_request_cancel(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_community_join_requests_list(text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_community_join_request_cancel(text, text) TO service_role;
