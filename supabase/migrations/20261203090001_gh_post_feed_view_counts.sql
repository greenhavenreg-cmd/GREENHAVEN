-- RUN572: expose persisted post view counters in the canonical feed payload.
-- This is a read-model correction only; counters remain server-owned.
CREATE OR REPLACE FUNCTION public.gh_post_list_feed_v3(
  p_viewer_id text,
  p_limit integer DEFAULT 40,
  p_before_ms bigint DEFAULT NULL,
  p_before_id text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 40), 1), 100);
  v_rows jsonb;
BEGIN
  IF NULLIF(trim(p_viewer_id), '') IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'VIEWER_REQUIRED');
  END IF;
  IF (p_before_ms IS NULL) <> (p_before_id IS NULL) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_FEED_CURSOR');
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(q) ORDER BY q."createdAt" DESC, q.id DESC), '[]'::jsonb)
    INTO v_rows
  FROM (
    SELECT p.id,
      p.author_id AS "authorId",
      p.author_name AS "authorName",
      p.author_photo AS "authorPhoto",
      p.content, p.images, p.video, p.pdf,
      p.pdf_name AS "pdfName",
      p.visibility,
      p.community_id AS "communityId",
      p.community_name AS "communityName",
      p.content_type AS "contentType",
      p.like_count AS likes,
      p.comment_count AS "commentCount",
      p.share_count AS shares,
      COALESCE(p.view_count, 0) AS "viewCount",
      COALESCE(p.qualified_view_count, 0) AS "qualifiedViewCount",
      COALESCE(p.upvote_count, 0) AS "upvoteCount",
      COALESCE(p.downvote_count, 0) AS "downvoteCount",
      p.is_edited AS "isEdited",
      (extract(epoch FROM p.created_at) * 1000)::bigint AS "createdAt",
      (extract(epoch FROM p.deleted_at) * 1000)::bigint AS "deletedAt",
      EXISTS (SELECT 1 FROM public.gh_post_reactions r
              WHERE r.post_id = p.id AND r.user_id = trim(p_viewer_id) AND r.reaction = 'like') AS "likedByMe",
      (SELECT c.choice FROM public.gh_post_curations c
       WHERE c.post_id = p.id AND c.user_id = trim(p_viewer_id) LIMIT 1) AS "viewerCurationChoice"
    FROM public.gh_posts p
    WHERE p.deleted_at IS NULL
      AND p.archived_at IS NULL
      AND public.gh_post_viewer_can_read(trim(p_viewer_id), p.id)
      AND (p_before_ms IS NULL
        OR (extract(epoch FROM p.created_at) * 1000)::bigint < p_before_ms
        OR ((extract(epoch FROM p.created_at) * 1000)::bigint = p_before_ms AND p.id < p_before_id))
    ORDER BY p.created_at DESC, p.id DESC
    LIMIT v_limit
  ) q;
  RETURN jsonb_build_object('ok', true, 'posts', v_rows);
END;
$$;
REVOKE ALL ON FUNCTION public.gh_post_list_feed_v3(text, integer, bigint, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_post_list_feed_v3(text, integer, bigint, text) TO service_role;


-- Keep reaction rosters aligned with the canonical post visibility contract.
CREATE OR REPLACE FUNCTION public.gh_list_post_reactions(
  p_actor_id text,
  p_post_id text,
  p_reaction text DEFAULT 'like',
  p_limit integer DEFAULT 50
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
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

  SELECT COALESCE(jsonb_agg(row_to_json(q)::jsonb ORDER BY q."createdAt" DESC), '[]'::jsonb)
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
    ORDER BY r.created_at DESC
    LIMIT v_limit
  ) q;

  RETURN jsonb_build_object(
    'ok', true,
    'postId', p_post_id,
    'reaction', v_reaction,
    'users', COALESCE(v_rows, '[]'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.gh_list_post_reactions(text, text, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gh_list_post_reactions(text, text, text, integer) TO service_role;
