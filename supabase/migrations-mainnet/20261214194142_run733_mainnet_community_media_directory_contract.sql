-- Mainnet-only Community media bucket and API-compatible member directory.
-- Does not alter unrelated Community tables or financial systems.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'gh-media',
  'gh-media',
  false,
  52428800,
  ARRAY[
    'application/pdf',
    'audio/aac', 'audio/flac', 'audio/mp4', 'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/webm',
    'image/avif', 'image/gif', 'image/jpeg', 'image/png', 'image/webp',
    'video/mp4', 'video/quicktime', 'video/webm'
  ]::text[]
)
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE OR REPLACE FUNCTION public.gh_community_member_directory(
  p_community_id text,
  p_viewer_id text,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_role text;
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
  v_offset integer := LEAST(GREATEST(COALESCE(p_offset, 0), 0), 5000);
  v_total integer := 0;
  v_members jsonb := '[]'::jsonb;
BEGIN
  SELECT m.role INTO v_role
  FROM public.gh_community_members AS m
  WHERE m.community_id = p_community_id
    AND m.gh_user_id = p_viewer_id
    AND m.status = 'active';

  IF v_role IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
  END IF;

  SELECT count(*)::integer INTO v_total
  FROM public.gh_community_members AS m
  WHERE m.community_id = p_community_id
    AND m.status = 'active';

  SELECT COALESCE(jsonb_agg(to_jsonb(q) ORDER BY q."joinedAt" DESC, q."userId" ASC), '[]'::jsonb)
    INTO v_members
  FROM (
    SELECT
      m.gh_user_id AS "userId",
      m.role,
      m.status,
      (extract(epoch FROM m.joined_at) * 1000)::bigint AS "joinedAt",
      COALESCE(p.display_name, p.username, 'Member') AS "displayName",
      CASE
        WHEN jsonb_typeof(p.photos) = 'array' AND jsonb_array_length(p.photos) > 0
        THEN p.photos ->> 0
        ELSE ''
      END AS "avatarUrl"
    FROM public.gh_community_members AS m
    LEFT JOIN public.gh_user_profiles AS p ON p.gh_user_id = m.gh_user_id
    WHERE m.community_id = p_community_id
      AND m.status = 'active'
    ORDER BY m.joined_at DESC, m.gh_user_id ASC
    LIMIT v_limit OFFSET v_offset
  ) AS q;

  RETURN jsonb_build_object(
    'ok', true,
    'members', v_members,
    'total', v_total,
    'hasMore', (v_offset + jsonb_array_length(v_members)) < v_total,
    'viewerRole', v_role,
    'limit', v_limit,
    'offset', v_offset
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.gh_community_member_directory(text, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_community_member_directory(text, text, integer, integer) TO service_role;