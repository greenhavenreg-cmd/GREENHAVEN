
-- Testnet profile-access and follow-integrity reconciliation.
-- Mainnet already has the profile visibility helper; this migration is for the
-- isolated Testnet database only. It does not touch wallet, payments or balances.
CREATE OR REPLACE FUNCTION public.gh_profile_viewer_can_read(p_owner_id text, p_viewer_id text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  owner_id text := trim(COALESCE(p_owner_id, ''));
  viewer_id text := trim(COALESCE(p_viewer_id, ''));
  visibility text;
BEGIN
  IF owner_id = '' OR viewer_id = '' THEN RETURN false; END IF;
  IF owner_id = viewer_id THEN RETURN true; END IF;
  IF EXISTS (
    SELECT 1 FROM public.ghc_user_blocks b
    WHERE (b.blocker_id = viewer_id AND b.blocked_id = owner_id)
       OR (b.blocker_id = owner_id AND b.blocked_id = viewer_id)
  ) THEN RETURN false; END IF;
  SELECT lower(COALESCE(
    p.profile_payload->'privacySettings'->>'profileVisibility',
    p.profile_payload->'privacy'->>'profileVisibility',
    p.profile_payload->>'profileVisibility',
    p.profile_payload->>'visibility',
    'everyone'
  ))
  INTO visibility
  FROM public.gh_user_profiles p
  WHERE p.gh_user_id = owner_id AND p.onboarded = true;
  IF NOT FOUND THEN RETURN false; END IF;
  IF visibility IN ('everyone', 'public') THEN RETURN true; END IF;
  IF visibility = 'matches-only' THEN
    RETURN EXISTS (
      SELECT 1 FROM public.ghc_match_signals a
      WHERE a.from_user_id = viewer_id AND a.to_user_id = owner_id AND a.signal = 'like'
    ) AND EXISTS (
      SELECT 1 FROM public.ghc_match_signals b
      WHERE b.from_user_id = owner_id AND b.to_user_id = viewer_id AND b.signal = 'like'
    );
  END IF;
  RETURN false;
END;
$function$;
REVOKE ALL ON FUNCTION public.gh_profile_viewer_can_read(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_profile_viewer_can_read(text, text) TO service_role;


CREATE OR REPLACE FUNCTION public.gh_follow_set(p_follower_id text, p_following_id text, p_follow boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE a text:=trim(COALESCE(p_follower_id,'')); b text:=trim(COALESCE(p_following_id,'')); pair text;
BEGIN IF a='' OR b='' OR a=b OR p_follow IS NULL OR length(a)>180 OR length(b)>180 THEN RETURN jsonb_build_object('ok',false,'error','SELF'); END IF;
 pair:=LEAST(a,b)||':'||GREATEST(a,b); PERFORM pg_advisory_xact_lock(hashtextextended(pair,0));
 IF EXISTS(SELECT 1 FROM public.ghc_user_blocks WHERE (blocker_id=a AND blocked_id=b) OR (blocker_id=b AND blocked_id=a)) THEN RETURN jsonb_build_object('ok',false,'error','BLOCKED'); END IF;
 IF NOT EXISTS(SELECT 1 FROM public.gh_user_profiles WHERE gh_user_id=b AND onboarded=true) THEN RETURN jsonb_build_object('ok',false,'error','USER_NOT_FOUND'); END IF;
 IF p_follow THEN INSERT INTO public.gh_follows(follower_id,following_id) VALUES(a,b) ON CONFLICT DO NOTHING; ELSE DELETE FROM public.gh_follows WHERE follower_id=a AND following_id=b; END IF;
 RETURN jsonb_build_object('ok',true,'following',EXISTS(SELECT 1 FROM public.gh_follows WHERE follower_id=a AND following_id=b)); END $function$
;

CREATE OR REPLACE FUNCTION public.gh_media_authorize_viewer(p_media_id text, p_viewer_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_asset public.gh_media_assets%ROWTYPE; v_allowed boolean := false; v_owner boolean := false;
BEGIN
 IF COALESCE(trim(p_media_id),'')='' OR COALESCE(trim(p_viewer_id),'')='' THEN
  RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
 SELECT * INTO v_asset FROM public.gh_media_assets WHERE id=trim(p_media_id)
  AND status='ready' AND deleted_at IS NULL;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
 v_owner := v_asset.owner_id=trim(p_viewer_id);
 IF v_owner THEN v_allowed:=true;
 ELSE
  -- Posts: same audience rules as the feed, with current block and community membership checks.
  SELECT EXISTS (
   SELECT 1 FROM public.gh_post_media pm JOIN public.gh_posts p ON p.id=pm.post_id
   WHERE pm.media_id=v_asset.id AND p.deleted_at IS NULL AND p.author_id=v_asset.owner_id
    AND NOT EXISTS (SELECT 1 FROM public.ghc_user_blocks b
      WHERE (b.blocker_id=trim(p_viewer_id) AND b.blocked_id=p.author_id)
         OR (b.blocker_id=p.author_id AND b.blocked_id=trim(p_viewer_id)))
    AND (p.community_id IS NULL OR EXISTS (SELECT 1 FROM public.gh_community_members cm
      WHERE cm.community_id=p.community_id AND cm.gh_user_id=trim(p_viewer_id) AND cm.status='active'))
    AND (p.visibility='public'
      OR (p.visibility='followers' AND EXISTS (SELECT 1 FROM public.gh_follows f WHERE f.follower_id=trim(p_viewer_id) AND f.following_id=p.author_id))
      OR (p.visibility='mutuals' AND EXISTS (SELECT 1 FROM public.gh_follows f WHERE f.follower_id=trim(p_viewer_id) AND f.following_id=p.author_id)
        AND EXISTS (SELECT 1 FROM public.gh_follows f WHERE f.follower_id=p.author_id AND f.following_id=trim(p_viewer_id))))
  ) INTO v_allowed;

  -- Stories: audience and expiry are evaluated at delivery time, not when a URL was issued.
  IF NOT v_allowed THEN
   SELECT EXISTS (SELECT 1 FROM public.gh_stories s
    WHERE s.owner_id=v_asset.owner_id AND s.status IN ('published','highlight') AND s.expires_at>now()
      AND (s.media_url=v_asset.public_url OR position('/api/media/'||v_asset.id||'/content' in COALESCE(s.media_url,''))>0)
      AND NOT EXISTS (SELECT 1 FROM public.ghc_user_blocks b
       WHERE (b.blocker_id=trim(p_viewer_id) AND b.blocked_id=s.owner_id)
          OR (b.blocker_id=s.owner_id AND b.blocked_id=trim(p_viewer_id)))
      AND (s.audience='everyone'
       OR (s.audience='followers' AND EXISTS (SELECT 1 FROM public.gh_follows f WHERE f.follower_id=trim(p_viewer_id) AND f.following_id=s.owner_id))
       OR (s.audience='friends' AND EXISTS (SELECT 1 FROM public.gh_follows f WHERE f.follower_id=trim(p_viewer_id) AND f.following_id=s.owner_id)
          AND EXISTS (SELECT 1 FROM public.gh_follows f WHERE f.follower_id=s.owner_id AND f.following_id=trim(p_viewer_id))))
   ) INTO v_allowed;
  END IF;

  -- Public profile photos are visible only when the profile record exists and neither party blocks the other.
  IF NOT v_allowed THEN
   SELECT EXISTS (SELECT 1 FROM public.gh_user_profiles up
    WHERE up.gh_user_id=v_asset.owner_id
      AND (up.photos::text LIKE '%'||COALESCE(v_asset.public_url,'__NO_LEGACY_URL__')||'%'
        OR up.cover_photo=v_asset.public_url
        OR up.photos::text LIKE '%/api/media/'||v_asset.id||'/content%'
        OR position('/api/media/'||v_asset.id||'/content' in COALESCE(up.cover_photo,''))>0)
      AND public.gh_profile_viewer_can_read(up.gh_user_id, trim(p_viewer_id))
   ) INTO v_allowed;
  END IF;

  -- Messages: only current members of the conversation may read attachments sent by the asset owner.
  IF NOT v_allowed THEN
   SELECT EXISTS (SELECT 1 FROM public.gh_messages msg
    JOIN public.gh_conversation_members cm ON cm.conversation_id=msg.conversation_id
    WHERE msg.sender_id=v_asset.owner_id AND msg.deleted_at IS NULL
      AND cm.gh_user_id=trim(p_viewer_id) AND cm.left_at IS NULL
      AND (msg.meta::text LIKE '%'||COALESCE(v_asset.public_url,'__NO_LEGACY_URL__')||'%'
        OR msg.meta::text LIKE '%/api/media/'||v_asset.id||'/content%')
      AND NOT EXISTS (SELECT 1 FROM public.ghc_user_blocks b
       WHERE (b.blocker_id=trim(p_viewer_id) AND b.blocked_id=msg.sender_id)
          OR (b.blocker_id=msg.sender_id AND b.blocked_id=trim(p_viewer_id)))
   ) INTO v_allowed;
  END IF;

  -- Marketplace media is visible only while the owning listing is active.
  IF NOT v_allowed THEN
   SELECT EXISTS (SELECT 1 FROM public.gh_marketplace_listings l
    WHERE l.seller_id=v_asset.owner_id AND l.status='active'
      AND (l.metadata::text LIKE '%'||COALESCE(v_asset.public_url,'__NO_LEGACY_URL__')||'%'
        OR l.metadata::text LIKE '%/api/media/'||v_asset.id||'/content%')
      AND NOT EXISTS (SELECT 1 FROM public.ghc_user_blocks b
       WHERE (b.blocker_id=trim(p_viewer_id) AND b.blocked_id=l.seller_id)
          OR (b.blocker_id=l.seller_id AND b.blocked_id=trim(p_viewer_id)))
   ) INTO v_allowed;
  END IF;
 END IF;
 IF NOT v_allowed THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
 IF v_asset.storage_path NOT LIKE v_asset.owner_id || '/%' OR position('..' in v_asset.storage_path)>0 THEN
  RETURN jsonb_build_object('ok',false,'error','MEDIA_RECORD_INVALID'); END IF;
 RETURN jsonb_build_object('ok',true,'mediaId',v_asset.id,'ownerId',v_asset.owner_id,
   'bucket',v_asset.bucket,'storagePath',v_asset.storage_path,'mime',v_asset.mime_type,'kind',v_asset.media_kind);
END; $function$
;

NOTIFY pgrst, 'reload schema';
