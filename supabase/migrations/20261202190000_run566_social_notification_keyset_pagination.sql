-- RUN566: deterministic keyset pagination for the legacy social notification store.
-- Additive RPC: retain the legacy millisecond-cursor function for older clients.
CREATE OR REPLACE FUNCTION public.gh_social_notifications_list_v2(
  p_recipient_id text,
  p_limit integer DEFAULT 40,
  p_before_created_at timestamptz DEFAULT NULL,
  p_before_id text DEFAULT NULL,
  p_unread_only boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rows jsonb;
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 40), 1), 101);
BEGIN
  IF p_recipient_id IS NULL OR length(trim(p_recipient_id)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'RECIPIENT_REQUIRED');
  END IF;
  IF (p_before_created_at IS NULL) <> (p_before_id IS NULL) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_CURSOR');
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(q)::jsonb ORDER BY q."cursorCreatedAt" DESC, q.id DESC), '[]'::jsonb)
    INTO v_rows
  FROM (
    SELECT
      n.id,
      n.recipient_user_id AS "recipientUserId",
      n.actor_user_id AS "actorUserId",
      n.notification_type AS type,
      n.entity_type AS "entityType",
      n.entity_id AS "entityId",
      n.title,
      n.body,
      n.metadata,
      n.read_at AS "readAt",
      (extract(epoch from n.created_at) * 1000)::bigint AS "createdAt",
      n.created_at AS "cursorCreatedAt"
    FROM public.gh_social_notifications n
    WHERE n.recipient_user_id = trim(p_recipient_id)
      AND (NOT p_unread_only OR n.read_at IS NULL)
      AND (
        p_before_created_at IS NULL
        OR n.created_at < p_before_created_at
        OR (n.created_at = p_before_created_at AND n.id < p_before_id)
      )
    ORDER BY n.created_at DESC, n.id DESC
    LIMIT v_limit
  ) q;

  RETURN jsonb_build_object('ok', true, 'notifications', COALESCE(v_rows, '[]'::jsonb));
END;
$$;

REVOKE ALL ON FUNCTION public.gh_social_notifications_list_v2(text, integer, timestamptz, text, boolean)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_social_notifications_list_v2(text, integer, timestamptz, text, boolean)
  TO service_role;
COMMENT ON FUNCTION public.gh_social_notifications_list_v2(text, integer, timestamptz, text, boolean) IS
  'RUN566 deterministic social notification keyset pagination using created_at and id tie-breaker; service_role only.';
