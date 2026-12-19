-- RUN574: distinguish unique accounts who viewed a post from repeat view events.
-- This is a read-model addition; existing view_count remains the total deduplicated event count.

CREATE OR REPLACE FUNCTION public.gh_post_unique_viewer_counts(
  p_post_ids text[]
) RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_ids text[];
  v_counts jsonb;
BEGIN
  SELECT COALESCE(array_agg(DISTINCT trim(requested.post_id)), ARRAY[]::text[])
    INTO v_ids
  FROM unnest(COALESCE(p_post_ids, ARRAY[]::text[])) AS requested(post_id)
  WHERE NULLIF(trim(requested.post_id), '') IS NOT NULL;

  IF cardinality(v_ids) > 100 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'TOO_MANY_POSTS');
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'postId', q.content_id,
    'uniqueViewerCount', q.viewer_count
  )), '[]'::jsonb)
  INTO v_counts
  FROM (
    SELECT requested.post_id AS content_id,
      COUNT(DISTINCT e.actor_id)::integer AS viewer_count
    FROM unnest(v_ids) AS requested(post_id)
    JOIN public.gh_posts p ON p.id = requested.post_id AND p.deleted_at IS NULL
    LEFT JOIN public.gh_content_events e
      ON e.content_id = p.id
      AND e.content_kind = 'post'
      AND e.event_type IN ('view', 'qualified_view')
      AND e.actor_id IS DISTINCT FROM p.author_id
    GROUP BY requested.post_id
  ) q;

  RETURN jsonb_build_object('ok', true, 'counts', COALESCE(v_counts, '[]'::jsonb));
END;
$$;

REVOKE ALL ON FUNCTION public.gh_post_unique_viewer_counts(text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_post_unique_viewer_counts(text[]) TO service_role;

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
      (SELECT COUNT(DISTINCT e.actor_id)::integer
       FROM public.gh_content_events e
       WHERE e.content_id = p.id
         AND e.content_kind = 'post'
         AND e.event_type IN ('view', 'qualified_view')
         AND e.actor_id IS DISTINCT FROM p.author_id) AS "uniqueViewerCount",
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
