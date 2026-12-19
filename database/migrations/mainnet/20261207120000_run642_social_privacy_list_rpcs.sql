-- RUN642: server-only, actor-scoped read functions for private block/restrict lists.
-- The underlying tables remain inaccessible to anon/authenticated; no table grants are widened.
BEGIN;

CREATE OR REPLACE FUNCTION public.gh_social_block_list(p_user_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id text := trim(coalesce(p_user_id, ''));
  v_ids jsonb;
BEGIN
  IF v_user_id = '' OR length(v_user_id) > 160 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_USER');
  END IF;

  SELECT coalesce(jsonb_agg(q.blocked_id ORDER BY q.created_at DESC, q.blocked_id), '[]'::jsonb)
    INTO v_ids
    FROM (
      SELECT b.blocked_id, b.created_at
        FROM public.ghc_user_blocks b
       WHERE b.blocker_id = v_user_id
       ORDER BY b.created_at DESC, b.blocked_id
       LIMIT 1000
    ) q;

  RETURN jsonb_build_object('ok', true, 'blockedIds', v_ids);
END;
$$;

CREATE OR REPLACE FUNCTION public.gh_social_restrict_list(p_user_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id text := trim(coalesce(p_user_id, ''));
  v_ids jsonb;
BEGIN
  IF v_user_id = '' OR length(v_user_id) > 160 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_USER');
  END IF;

  SELECT coalesce(jsonb_agg(q.restricted_id ORDER BY q.created_at DESC, q.restricted_id), '[]'::jsonb)
    INTO v_ids
    FROM (
      SELECT r.restricted_id, r.created_at
        FROM public.gh_user_restricts r
       WHERE r.restrictor_id = v_user_id
       ORDER BY r.created_at DESC, r.restricted_id
       LIMIT 1000
    ) q;

  RETURN jsonb_build_object('ok', true, 'restrictedIds', v_ids);
END;
$$;

REVOKE ALL ON FUNCTION public.gh_social_block_list(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gh_social_restrict_list(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_social_block_list(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_social_restrict_list(text) TO service_role;

COMMIT;
