-- RUN573: bounded offset pagination for post engagement identity rosters.
-- Existing authorization semantics are preserved; stable secondary ordering prevents skips.
DROP FUNCTION IF EXISTS public.gh_list_post_reactions(text, text, text, integer);
DROP FUNCTION IF EXISTS public.gh_list_post_votes(text, text, text, integer);
DROP FUNCTION IF EXISTS public.gh_list_post_viewers(text, text, integer);

CREATE OR REPLACE FUNCTION public.gh_list_post_reactions(
  p_actor_id text,
  p_post_id text,
  p_reaction text DEFAULT 'like',
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
  v_offset integer := LEAST(GREATEST(COALESCE(p_offset, 0), 0), 100000);
  v_reaction text := lower(trim(COALESCE(p_reaction, 'like')));
  v_actor text := trim(COALESCE(p_actor_id, ''));
  v_rows jsonb;
BEGIN
  IF p_post_id IS NULL OR length(trim(p_post_id)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_POST');
  END IF;
  IF v_actor = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'ACTOR_REQUIRED');
  END IF;
  -- Reuse the canonical visibility decision, including mutual-follow and
  -- community membership rules. A roster must never reveal a hidden post.
  IF NOT public.gh_post_viewer_can_read(v_actor, p_post_id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(q)::jsonb ORDER BY q."createdAt" DESC, q."userId" ASC), '[]'::jsonb)
  INTO v_rows
  FROM (
    SELECT
      r.user_id AS "userId",
      COALESCE(pr.display_name, pr.username, 'Member') AS "displayName",
      CASE
        WHEN jsonb_typeof(pr.photos) = 'array' AND jsonb_array_length(pr.photos) > 0
          THEN pr.photos->>0
        ELSE ''
      END AS "avatarUrl",
      r.reaction AS "reaction",
      (extract(epoch from r.created_at)*1000)::bigint AS "createdAt"
    FROM public.gh_post_reactions r
    LEFT JOIN public.gh_user_profiles pr ON pr.gh_user_id = r.user_id
    WHERE r.post_id = p_post_id
      AND (v_reaction = '' OR r.reaction = v_reaction)
    ORDER BY r.created_at DESC, r.user_id ASC
    LIMIT v_limit OFFSET v_offset
  ) q;

  RETURN jsonb_build_object(
    'ok', true,
    'postId', p_post_id,
    'reaction', v_reaction,
    'users', COALESCE(v_rows, '[]'::jsonb)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.gh_list_post_votes(
  p_actor_id text,
  p_post_id text,
  p_choice text DEFAULT NULL,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
  v_offset integer := LEAST(GREATEST(COALESCE(p_offset, 0), 0), 100000);
  v_choice text := lower(trim(COALESCE(p_choice, '')));
  v_author text;
  v_rows jsonb;
BEGIN
  IF p_post_id IS NULL OR length(trim(p_post_id)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_POST');
  END IF;
  SELECT author_id INTO v_author FROM public.gh_posts WHERE id = p_post_id AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  END IF;
  -- Owner-only: who upvoted/downvoted is sensitive curation signal
  IF v_author IS DISTINCT FROM trim(COALESCE(p_actor_id, '')) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'gh_post_curations'
  ) THEN
    RETURN jsonb_build_object('ok', true, 'users', '[]'::jsonb, 'message', 'CURATION_TABLE_MISSING');
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(q)::jsonb ORDER BY q."createdAt" DESC, q."userId" ASC), '[]'::jsonb)
  INTO v_rows
  FROM (
    SELECT
      v.user_id AS "userId",
      COALESCE(pr.display_name, pr.username, 'Member') AS "displayName",
      CASE
        WHEN jsonb_typeof(pr.photos) = 'array' AND jsonb_array_length(pr.photos) > 0
          THEN pr.photos->>0
        ELSE ''
      END AS "avatarUrl",
      v.choice AS "choice",
      (extract(epoch from v.updated_at)*1000)::bigint AS "createdAt"
    FROM public.gh_post_curations v
    LEFT JOIN public.gh_user_profiles pr ON pr.gh_user_id = v.user_id
    WHERE v.post_id = p_post_id
      AND v.choice IN ('upvote', 'downvote')
      AND (v_choice = '' OR v.choice = v_choice)
    ORDER BY v.updated_at DESC, v.user_id ASC
    LIMIT v_limit OFFSET v_offset
  ) q;

  RETURN jsonb_build_object(
    'ok', true,
    'postId', p_post_id,
    'choice', NULLIF(v_choice, ''),
    'users', COALESCE(v_rows, '[]'::jsonb)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.gh_list_post_viewers(
  p_actor_id text,
  p_post_id text,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
  v_offset integer := LEAST(GREATEST(COALESCE(p_offset, 0), 0), 100000);
  v_author text;
  v_rows jsonb;
BEGIN
  IF p_post_id IS NULL OR length(trim(p_post_id)) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_POST');
  END IF;
  SELECT author_id INTO v_author FROM public.gh_posts WHERE id = p_post_id AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  END IF;
  IF v_author IS DISTINCT FROM trim(COALESCE(p_actor_id, '')) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'gh_content_events'
  ) THEN
    RETURN jsonb_build_object('ok', true, 'users', '[]'::jsonb, 'message', 'EVENTS_TABLE_MISSING');
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(q)::jsonb ORDER BY q."lastViewedAt" DESC, q."userId" ASC), '[]'::jsonb)
  INTO v_rows
  FROM (
    SELECT
      e.actor_id AS "userId",
      COALESCE(pr.display_name, pr.username, 'Member') AS "displayName",
      CASE
        WHEN jsonb_typeof(pr.photos) = 'array' AND jsonb_array_length(pr.photos) > 0
          THEN pr.photos->>0
        ELSE ''
      END AS "avatarUrl",
      (extract(epoch from max(e.created_at))*1000)::bigint AS "lastViewedAt",
      count(*)::int AS "viewEvents"
    FROM public.gh_content_events e
    LEFT JOIN public.gh_user_profiles pr ON pr.gh_user_id = e.actor_id
    WHERE e.content_id = p_post_id
      AND e.content_kind = 'post'
      AND e.event_type IN ('view', 'qualified_view')
      AND e.actor_id IS DISTINCT FROM v_author
    GROUP BY e.actor_id, pr.display_name, pr.username, pr.photos
    ORDER BY max(e.created_at) DESC, e.actor_id ASC
    LIMIT v_limit OFFSET v_offset
  ) q;

  RETURN jsonb_build_object(
    'ok', true,
    'postId', p_post_id,
    'users', COALESCE(v_rows, '[]'::jsonb)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.gh_list_post_reactions(text, text, text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gh_list_post_votes(text, text, text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gh_list_post_viewers(text, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_list_post_reactions(text, text, text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_list_post_votes(text, text, text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_list_post_viewers(text, text, integer, integer) TO service_role;
