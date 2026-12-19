-- Align Testnet media authorization with the canonical profile privacy gate.
-- This includes nested privacySettings, matches-only visibility, onboarding, and two-way blocks.
CREATE OR REPLACE FUNCTION public.gh_media_authorize_viewer(p_media_id text, p_viewer_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
      DECLARE
        v_asset public.gh_media_assets%ROWTYPE;
        v_allowed boolean := false;
        v_owner boolean := false;
      BEGIN
        IF COALESCE(trim(p_media_id), '') = '' OR COALESCE(trim(p_viewer_id), '') = '' THEN
          RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
        END IF;

        SELECT * INTO v_asset
        FROM public.gh_media_assets
        WHERE id = trim(p_media_id)
          AND status = 'ready'
          AND deleted_at IS NULL;
        IF NOT FOUND THEN
          RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
        END IF;

        v_owner := v_asset.owner_id = trim(p_viewer_id);
        IF v_owner THEN
          v_allowed := true;
        ELSE
          SELECT EXISTS (
            SELECT 1
            FROM public.gh_post_media pm
            JOIN public.gh_posts p ON p.id = pm.post_id
            WHERE pm.media_id = v_asset.id
              AND p.deleted_at IS NULL
              AND p.author_id = v_asset.owner_id
              AND NOT EXISTS (
                SELECT 1 FROM public.ghc_user_blocks b
                WHERE (b.blocker_id = trim(p_viewer_id) AND b.blocked_id = p.author_id)
                   OR (b.blocker_id = p.author_id AND b.blocked_id = trim(p_viewer_id))
              )
              AND (p.community_id IS NULL OR EXISTS (
                SELECT 1 FROM public.gh_community_members cm
                WHERE cm.community_id = p.community_id
                  AND cm.gh_user_id = trim(p_viewer_id)
                  AND cm.status = 'active'
              ))
              AND (
                p.visibility = 'public'
                OR (p.visibility = 'followers' AND EXISTS (
                  SELECT 1 FROM public.gh_follows f
                  WHERE f.follower_id = trim(p_viewer_id) AND f.following_id = p.author_id
                ))
                OR (p.visibility = 'mutuals'
                  AND EXISTS (SELECT 1 FROM public.gh_follows f
                    WHERE f.follower_id = trim(p_viewer_id) AND f.following_id = p.author_id)
                  AND EXISTS (SELECT 1 FROM public.gh_follows f
                    WHERE f.follower_id = p.author_id AND f.following_id = trim(p_viewer_id)))
              )
          ) INTO v_allowed;

          IF NOT v_allowed THEN
            SELECT EXISTS (
              SELECT 1 FROM public.gh_stories s
              WHERE s.owner_id = v_asset.owner_id
                AND s.status IN ('published', 'highlight')
                AND s.expires_at > now()
                AND (s.media_url = v_asset.public_url
                  OR position('/api/media/' || v_asset.id || '/content' IN COALESCE(s.media_url, '')) > 0)
                AND NOT EXISTS (
                  SELECT 1 FROM public.ghc_user_blocks b
                  WHERE (b.blocker_id = trim(p_viewer_id) AND b.blocked_id = s.owner_id)
                     OR (b.blocker_id = s.owner_id AND b.blocked_id = trim(p_viewer_id))
                )
                AND (
                  s.audience = 'everyone'
                  OR (s.audience = 'followers' AND EXISTS (
                    SELECT 1 FROM public.gh_follows f
                    WHERE f.follower_id = trim(p_viewer_id) AND f.following_id = s.owner_id
                  ))
                  OR (s.audience = 'friends'
                    AND EXISTS (SELECT 1 FROM public.gh_follows f
                      WHERE f.follower_id = trim(p_viewer_id) AND f.following_id = s.owner_id)
                    AND EXISTS (SELECT 1 FROM public.gh_follows f
                      WHERE f.follower_id = s.owner_id AND f.following_id = trim(p_viewer_id)))
                )
            ) INTO v_allowed;
          END IF;

          -- Current and historical profile photos use the same live privacy/block gate.
          IF NOT v_allowed THEN
            SELECT EXISTS (
              SELECT 1
              FROM public.gh_user_profiles up
              WHERE up.gh_user_id = v_asset.owner_id
                AND (
                  up.photos::text LIKE '%' || COALESCE(v_asset.public_url, '__NO_LEGACY_URL__') || '%'
                  OR up.cover_photo = v_asset.public_url
                  OR up.photos::text LIKE '%/api/media/' || v_asset.id || '/content%'
                  OR position('/api/media/' || v_asset.id || '/content' IN COALESCE(up.cover_photo, '')) > 0
                  OR EXISTS (
                    SELECT 1
                    FROM (
                      SELECT jsonb_array_elements(
                        CASE WHEN jsonb_typeof(up.profile_payload->'profilePhotoHistory') = 'array'
                          THEN up.profile_payload->'profilePhotoHistory' ELSE '[]'::jsonb END
                      ) AS item
                      UNION ALL
                      SELECT jsonb_array_elements(
                        CASE WHEN jsonb_typeof(up.profile_payload->'coverPhotoHistory') = 'array'
                          THEN up.profile_payload->'coverPhotoHistory' ELSE '[]'::jsonb END
                      ) AS item
                    ) AS history
                    WHERE history.item->>'url' = v_asset.public_url
                       OR history.item->>'url' = '/api/media/' || v_asset.id || '/content'
                  )
                )
                AND public.gh_profile_viewer_can_read(up.gh_user_id, trim(p_viewer_id))
            ) INTO v_allowed;
          END IF;

          IF NOT v_allowed THEN
            SELECT EXISTS (
              SELECT 1
              FROM public.gh_messages msg
              JOIN public.gh_conversation_members cm ON cm.conversation_id = msg.conversation_id
              WHERE msg.sender_id = v_asset.owner_id
                AND msg.deleted_at IS NULL
                AND cm.gh_user_id = trim(p_viewer_id)
                AND cm.left_at IS NULL
                AND (
                  msg.meta::text LIKE '%' || COALESCE(v_asset.public_url, '__NO_LEGACY_URL__') || '%'
                  OR msg.meta::text LIKE '%/api/media/' || v_asset.id || '/content%'
                )
                AND NOT EXISTS (
                  SELECT 1 FROM public.ghc_user_blocks b
                  WHERE (b.blocker_id = trim(p_viewer_id) AND b.blocked_id = msg.sender_id)
                     OR (b.blocker_id = msg.sender_id AND b.blocked_id = trim(p_viewer_id))
                )
            ) INTO v_allowed;
          END IF;

          IF NOT v_allowed THEN
            SELECT EXISTS (
              SELECT 1
              FROM public.gh_marketplace_listings l
              WHERE l.seller_id = v_asset.owner_id
                AND l.status = 'active'
                AND (
                  l.metadata::text LIKE '%' || COALESCE(v_asset.public_url, '__NO_LEGACY_URL__') || '%'
                  OR l.metadata::text LIKE '%/api/media/' || v_asset.id || '/content%'
                )
                AND NOT EXISTS (
                  SELECT 1 FROM public.ghc_user_blocks b
                  WHERE (b.blocker_id = trim(p_viewer_id) AND b.blocked_id = l.seller_id)
                     OR (b.blocker_id = l.seller_id AND b.blocked_id = trim(p_viewer_id))
                )
            ) INTO v_allowed;
          END IF;
        END IF;

        IF NOT v_allowed THEN
          RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
        END IF;
        IF v_asset.storage_path NOT LIKE v_asset.owner_id || '/%'
           OR position('..' IN v_asset.storage_path) > 0 THEN
          RETURN jsonb_build_object('ok', false, 'error', 'MEDIA_RECORD_INVALID');
        END IF;

        RETURN jsonb_build_object(
          'ok', true,
          'mediaId', v_asset.id,
          'ownerId', v_asset.owner_id,
          'bucket', v_asset.bucket,
          'storagePath', v_asset.storage_path,
          'mime', v_asset.mime_type,
          'kind', v_asset.media_kind
        );
      END;
      $function$
