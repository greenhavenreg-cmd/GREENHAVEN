-- RUN755: align Mainnet media authorization RPC argument names with the shared API contract.
-- The app calls gh_media_authorize_viewer(p_media_id, p_viewer_id); Mainnet had
-- drifted to p_asset_id, causing PostgREST named-argument resolution to fail.
DROP FUNCTION IF EXISTS public.gh_media_authorize_viewer(text, text);

CREATE FUNCTION public.gh_media_authorize_viewer(p_media_id text, p_viewer_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  a public.gh_media_assets%ROWTYPE;
  l record;
  allowed boolean := false;
BEGIN
  IF COALESCE(trim(p_media_id), '') = '' OR COALESCE(trim(p_viewer_id), '') = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID');
  END IF;

  SELECT * INTO a
  FROM public.gh_media_assets
  WHERE id = p_media_id AND status = 'ready' AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  END IF;

  IF a.owner_id = trim(p_viewer_id) THEN
    RETURN jsonb_build_object(
      'ok', true, 'allowed', true, 'owner', true, 'mediaId', a.id,
      'ownerId', a.owner_id, 'bucket', a.bucket, 'storagePath', a.storage_path,
      'path', a.storage_path, 'mime', a.mime_type, 'kind', a.media_kind,
      'byteSize', a.byte_size
    );
  END IF;

  FOR l IN
    SELECT entity_type, entity_id
    FROM public.gh_media_asset_links
    WHERE asset_id = a.id
  LOOP
    allowed := false;
    IF l.entity_type = 'post' THEN
      allowed := public.gh_post_viewer_can_read(p_viewer_id, l.entity_id);
    ELSIF l.entity_type = 'story' THEN
      allowed := COALESCE((public.gh_story_view_authorized_v2(l.entity_id, p_viewer_id)->>'ok')::boolean, false);
    ELSIF l.entity_type = 'comment' THEN
      SELECT public.gh_post_viewer_can_read(p_viewer_id, c.post_id)
      INTO allowed
      FROM public.gh_post_comments c
      WHERE c.id = l.entity_id AND c.deleted_at IS NULL;
    ELSIF l.entity_type = 'message' THEN
      allowed := EXISTS (
        SELECT 1
        FROM public.gh_messages m
        JOIN public.gh_conversation_members cm ON cm.conversation_id = m.conversation_id
        WHERE m.id = l.entity_id AND m.deleted_at IS NULL
          AND cm.gh_user_id = p_viewer_id AND cm.left_at IS NULL
          AND NOT EXISTS (
            SELECT 1 FROM public.ghc_user_blocks b
            WHERE (b.blocker_id = p_viewer_id AND b.blocked_id = m.sender_id)
               OR (b.blocker_id = m.sender_id AND b.blocked_id = p_viewer_id)
          )
      );
    ELSIF l.entity_type = 'marketplace_listing' THEN
      allowed := EXISTS (
        SELECT 1 FROM public.gh_marketplace_listings x
        WHERE x.id = l.entity_id AND x.status = 'active'
          AND NOT EXISTS (
            SELECT 1 FROM public.ghc_user_blocks b
            WHERE (b.blocker_id = p_viewer_id AND b.blocked_id = x.seller_id)
               OR (b.blocker_id = x.seller_id AND b.blocked_id = p_viewer_id)
          )
      );
    ELSIF l.entity_type = 'community_resource' THEN
      allowed := EXISTS (
        SELECT 1
        FROM public.gh_community_resources r
        JOIN public.gh_community_members m ON m.community_id = r.community_id
        JOIN public.gh_communities c ON c.id = r.community_id
        WHERE r.id = l.entity_id AND m.gh_user_id = p_viewer_id
          AND m.status = 'active' AND c.deleted_at IS NULL
          AND NOT EXISTS (
            SELECT 1 FROM public.ghc_user_blocks b
            WHERE (b.blocker_id = p_viewer_id AND b.blocked_id = r.uploaded_by)
               OR (b.blocker_id = r.uploaded_by AND b.blocked_id = p_viewer_id)
          )
      );
    ELSIF l.entity_type = 'profile' THEN
      allowed := public.gh_profile_viewer_can_read(a.owner_id, p_viewer_id);
    END IF;

    IF allowed THEN
      RETURN jsonb_build_object(
        'ok', true, 'allowed', true, 'owner', false, 'mediaId', a.id,
        'ownerId', a.owner_id, 'bucket', a.bucket, 'storagePath', a.storage_path,
        'path', a.storage_path, 'mime', a.mime_type, 'kind', a.media_kind,
        'byteSize', a.byte_size
      );
    END IF;
  END LOOP;

  RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
END
$function$;

REVOKE ALL ON FUNCTION public.gh_media_authorize_viewer(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_media_authorize_viewer(text, text) TO service_role;
COMMENT ON FUNCTION public.gh_media_authorize_viewer(text, text)
IS 'Viewer-aware private media authorization; argument names match the shared API contract. Service role only.';
