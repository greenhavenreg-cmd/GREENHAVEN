-- Testnet-only restoration of Community RPCs called by the checked-in API routes.
-- Existing tables and role model are retained; no schema copy or data rewrite is performed.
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

CREATE OR REPLACE FUNCTION public.gh_community_announcement_mutate(
  p_community_id text,
  p_actor_id text,
  p_announcement_id text,
  p_action text,
  p_title text DEFAULT NULL,
  p_content text DEFAULT NULL,
  p_type text DEFAULT NULL,
  p_pinned boolean DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_role text;
  rec public.gh_community_announcements%ROWTYPE;
BEGIN
  v_role := public.gh_community_platform_role(p_community_id, p_actor_id);
  IF COALESCE(v_role, '') NOT IN ('owner', 'admin', 'moderator') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
  END IF;

  SELECT * INTO rec
  FROM public.gh_community_announcements
  WHERE id = p_announcement_id AND community_id = p_community_id
  FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND'); END IF;

  IF p_action = 'delete' THEN
    DELETE FROM public.gh_community_announcements WHERE id = rec.id;
  ELSIF p_action IN ('update', 'pin', 'unpin') THEN
    IF p_action = 'update' AND (
      NULLIF(trim(COALESCE(p_title, '')), '') IS NULL OR length(p_title) > 160 OR
      NULLIF(trim(COALESCE(p_content, '')), '') IS NULL OR length(p_content) > 10000 OR
      COALESCE(p_type, rec.announcement_type) NOT IN ('info', 'important', 'celebration', 'maintenance')
    ) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'INVALID');
    END IF;
    UPDATE public.gh_community_announcements
    SET title = CASE WHEN p_action = 'update' THEN trim(p_title) ELSE title END,
        content = CASE WHEN p_action = 'update' THEN trim(p_content) ELSE content END,
        announcement_type = CASE WHEN p_action = 'update' THEN COALESCE(p_type, announcement_type) ELSE announcement_type END,
        pinned = CASE WHEN p_action = 'pin' THEN true WHEN p_action = 'unpin' THEN false ELSE COALESCE(p_pinned, pinned) END,
        updated_at = now()
    WHERE id = rec.id
    RETURNING * INTO rec;
  ELSE
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_ACTION');
  END IF;

  INSERT INTO public.gh_community_moderation_log(id, community_id, actor_id, action, target_type, target_id, metadata)
  VALUES ('mlog_' || replace(gen_random_uuid()::text, '-', ''), p_community_id, p_actor_id, 'announcement', 'announcement', p_announcement_id, jsonb_build_object('operation', p_action));

  RETURN jsonb_build_object('ok', true, 'action', p_action, 'announcementId', p_announcement_id);
END;
$function$;

REVOKE ALL ON FUNCTION public.gh_community_announcement_mutate(text, text, text, text, text, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_community_announcement_mutate(text, text, text, text, text, text, text, boolean) TO service_role;

CREATE OR REPLACE FUNCTION public.gh_community_event_mutate(
  p_community_id text,
  p_actor_id text,
  p_event_id text,
  p_action text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_role text;
  v_creator text;
  v_status text;
BEGIN
  v_role := public.gh_community_platform_role(p_community_id, p_actor_id);
  SELECT creator_id, status INTO v_creator, v_status
  FROM public.gh_community_events
  WHERE id = p_event_id AND community_id = p_community_id
  FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND'); END IF;

  IF p_action = 'delete' THEN
    IF COALESCE(v_role, '') NOT IN ('owner', 'admin') AND v_creator <> p_actor_id THEN
      RETURN jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
    END IF;
    UPDATE public.gh_community_events SET status = 'cancelled', updated_at = now() WHERE id = p_event_id;
  ELSIF p_action = 'restore' THEN
    IF COALESCE(v_role, '') NOT IN ('owner', 'admin') THEN
      RETURN jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
    END IF;
    IF v_status <> 'cancelled' THEN RETURN jsonb_build_object('ok', false, 'error', 'NOT_CANCELLED'); END IF;
    UPDATE public.gh_community_events
    SET status = 'scheduled', updated_at = now()
    WHERE id = p_event_id AND ends_at > now();
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'EVENT_ENDED'); END IF;
  ELSE
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_ACTION');
  END IF;

  INSERT INTO public.gh_community_moderation_log(id, community_id, actor_id, action, target_type, target_id, metadata)
  VALUES ('mlog_' || replace(gen_random_uuid()::text, '-', ''), p_community_id, p_actor_id, 'event', 'event', p_event_id, jsonb_build_object('operation', p_action));

  RETURN jsonb_build_object('ok', true, 'status', CASE WHEN p_action = 'delete' THEN 'cancelled' ELSE 'scheduled' END);
END;
$function$;

REVOKE ALL ON FUNCTION public.gh_community_event_mutate(text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_community_event_mutate(text, text, text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.gh_community_resource_mutate(
  p_community_id text,
  p_actor_id text,
  p_resource_id text,
  p_action text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_role text;
  v_uploader text;
BEGIN
  v_role := public.gh_community_platform_role(p_community_id, p_actor_id);
  SELECT uploaded_by INTO v_uploader
  FROM public.gh_community_resources
  WHERE id = p_resource_id AND community_id = p_community_id
  FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND'); END IF;

  IF p_action = 'delete' THEN
    IF COALESCE(v_role, '') NOT IN ('owner', 'admin', 'moderator') AND v_uploader <> p_actor_id THEN
      RETURN jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
    END IF;
    DELETE FROM public.gh_community_resources WHERE id = p_resource_id;
  ELSIF p_action IN ('pin', 'unpin') THEN
    IF COALESCE(v_role, '') NOT IN ('owner', 'admin', 'moderator') THEN
      RETURN jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
    END IF;
    UPDATE public.gh_community_resources
    SET pinned = (p_action = 'pin'), updated_at = now()
    WHERE id = p_resource_id;
  ELSE
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_ACTION');
  END IF;

  INSERT INTO public.gh_community_moderation_log(id, community_id, actor_id, action, target_type, target_id, metadata)
  VALUES ('mlog_' || replace(gen_random_uuid()::text, '-', ''), p_community_id, p_actor_id, 'resource', 'resource', p_resource_id, jsonb_build_object('operation', p_action));

  RETURN jsonb_build_object('ok', true, 'action', p_action, 'resourceId', p_resource_id);
END;
$function$;

REVOKE ALL ON FUNCTION public.gh_community_resource_mutate(text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_community_resource_mutate(text, text, text, text) TO service_role;