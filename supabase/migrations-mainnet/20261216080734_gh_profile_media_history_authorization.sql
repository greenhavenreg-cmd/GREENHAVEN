-- Mainnet profile media links must cover current and historical profile media.
-- Reconcile links on every profile write so removed history entries lose access.
CREATE OR REPLACE FUNCTION public.gh_media_link_profile_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_url text;
  v_media_id text;
  v_referenced_ids text[] := ARRAY[]::text[];
BEGIN
  FOR v_url IN
    SELECT photo.value
    FROM jsonb_array_elements_text(
      CASE WHEN jsonb_typeof(NEW.photos) = 'array' THEN NEW.photos ELSE '[]'::jsonb END
    ) AS photo(value)
    UNION ALL
    SELECT NEW.cover_photo WHERE NULLIF(NEW.cover_photo, '') IS NOT NULL
    UNION ALL
    SELECT history.item->>'url'
    FROM jsonb_array_elements(
      CASE WHEN jsonb_typeof(NEW.profile_payload->'profilePhotoHistory') = 'array'
        THEN NEW.profile_payload->'profilePhotoHistory' ELSE '[]'::jsonb END
    ) AS history(item)
    UNION ALL
    SELECT history.item->>'url'
    FROM jsonb_array_elements(
      CASE WHEN jsonb_typeof(NEW.profile_payload->'coverPhotoHistory') = 'array'
        THEN NEW.profile_payload->'coverPhotoHistory' ELSE '[]'::jsonb END
    ) AS history(item)
  LOOP
    IF v_url ~ '^/api/media/(media_[a-z0-9]+_[a-z0-9]+)/content$' THEN
      v_media_id := substring(v_url FROM '^/api/media/(media_[a-z0-9]+_[a-z0-9]+)/content$');
      IF NOT (v_media_id = ANY(v_referenced_ids)) THEN
        v_referenced_ids := array_append(v_referenced_ids, v_media_id);
      END IF;
      INSERT INTO public.gh_media_asset_links(asset_id, owner_id, entity_type, entity_id)
      SELECT id, owner_id, 'profile', NEW.gh_user_id
      FROM public.gh_media_assets
      WHERE id = v_media_id
        AND owner_id = NEW.gh_user_id
        AND status = 'ready'
        AND deleted_at IS NULL
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;

  -- Removed photos/history entries must no longer authorize profile-media access.
  DELETE FROM public.gh_media_asset_links
  WHERE owner_id = NEW.gh_user_id
    AND entity_type = 'profile'
    AND entity_id = NEW.gh_user_id
    AND NOT (asset_id = ANY(v_referenced_ids));

  RETURN NEW;
END;
$function$;
