-- RUN597: apply actor mute preferences to every server-authoritative search category.
-- Cursor values are scoped and validated by the server route; SQL remains the
-- authority for visibility, blocks, and ordering. Existing RPCs are preserved.

CREATE OR REPLACE FUNCTION public.gh_search_people_v2(
  p_actor_id text, p_query text, p_limit integer DEFAULT 20,
  p_before_at timestamptz DEFAULT NULL, p_before_id text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_q text := lower(trim(coalesce(p_query,''))); v_limit integer := least(greatest(coalesce(p_limit,20),1),40); v_rows jsonb;
BEGIN
  IF length(v_q)<2 OR length(v_q)>80 THEN RETURN jsonb_build_object('ok',true,'people','[]'::jsonb); END IF;
  v_q := replace(replace(replace(v_q,'!','!!'),'%','!%'),'_','!_');
  SELECT coalesce(jsonb_agg(row_to_json(q)::jsonb),'[]'::jsonb) INTO v_rows FROM (
    SELECT p.gh_user_id AS "userId", coalesce(p.display_name,'') AS "displayName", coalesce(p.username,'') AS username,
      coalesce(p.bio,'') AS bio,
      CASE WHEN jsonb_typeof(p.photos)='array' AND jsonb_array_length(p.photos)>0 THEN p.photos->>0 ELSE '' END AS "avatarUrl",
      EXISTS(SELECT 1 FROM public.gh_follows f WHERE f.follower_id=trim(coalesce(p_actor_id,'')) AND f.following_id=p.gh_user_id) AS "isFollowing",
      coalesce(p.updated_at,'0001-01-01 00:00:00+00'::timestamptz) AS "_cursorAt", p.gh_user_id::text AS "_cursorId"
    FROM public.gh_user_profiles p
    WHERE p.onboarded IS TRUE AND p.gh_user_id IS NOT NULL
      AND (lower(coalesce(p.display_name,'')) LIKE '%'||v_q||'%' ESCAPE '!' OR lower(coalesce(p.username,'')) LIKE '%'||v_q||'%' ESCAPE '!')
      AND (nullif(trim(coalesce(p_actor_id,'')),'') IS NULL OR p.gh_user_id<>trim(p_actor_id))
      AND (p_before_at IS NULL OR (coalesce(p.updated_at,'0001-01-01 00:00:00+00'::timestamptz),p.gh_user_id::text)<(p_before_at,coalesce(p_before_id,'')))
      AND NOT EXISTS(SELECT 1 FROM public.ghc_user_blocks b WHERE nullif(trim(coalesce(p_actor_id,'')),'') IS NOT NULL AND ((b.blocker_id=trim(p_actor_id) AND b.blocked_id=p.gh_user_id) OR (b.blocker_id=p.gh_user_id AND b.blocked_id=trim(p_actor_id))))
      AND NOT EXISTS(SELECT 1 FROM public.gh_user_mutes m WHERE m.muter_id=trim(coalesce(p_actor_id,'')) AND m.muted_id=p.gh_user_id)
    ORDER BY coalesce(p.updated_at,'0001-01-01 00:00:00+00'::timestamptz) DESC,p.gh_user_id::text DESC LIMIT v_limit+1
  ) q;
  RETURN jsonb_build_object('ok',true,'people',coalesce(v_rows,'[]'::jsonb));
END; $$;

CREATE OR REPLACE FUNCTION public.gh_search_posts_v2(
  p_actor_id text, p_query text, p_limit integer DEFAULT 20, p_video_only boolean DEFAULT false,
  p_before_at timestamptz DEFAULT NULL, p_before_id text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_q text := lower(trim(coalesce(p_query,''))); v_limit integer := least(greatest(coalesce(p_limit,20),1),40); v_rows jsonb;
BEGIN
  IF length(v_q)<2 OR length(v_q)>80 THEN RETURN jsonb_build_object('ok',true,'posts','[]'::jsonb); END IF;
  v_q := replace(replace(replace(v_q,'!','!!'),'%','!%'),'_','!_');
  SELECT coalesce(jsonb_agg(row_to_json(q)::jsonb),'[]'::jsonb) INTO v_rows FROM (
    SELECT p.id,p.author_id AS "authorId",p.author_name AS "authorName",p.author_photo AS "authorPhoto",left(p.content,280) AS content,
      p.video,p.content_type AS "contentType",(extract(epoch from p.created_at)*1000)::bigint AS "createdAt",
      p.created_at AS "_cursorAt",p.id::text AS "_cursorId"
    FROM public.gh_posts p WHERE p.deleted_at IS NULL
      AND (lower(p.content) LIKE '%'||v_q||'%' ESCAPE '!' OR lower(coalesce(p.author_name,'')) LIKE '%'||v_q||'%' ESCAPE '!')
      AND (NOT p_video_only OR (p.video IS NOT NULL AND length(trim(p.video))>0 AND p.video NOT LIKE 'blob:%'))
      AND (p.visibility='public' OR p.author_id=trim(coalesce(p_actor_id,'')) OR (p.visibility='followers' AND EXISTS(SELECT 1 FROM public.gh_follows f WHERE f.follower_id=trim(p_actor_id) AND f.following_id=p.author_id)))
      AND (p_before_at IS NULL OR (p.created_at,p.id::text)<(p_before_at,coalesce(p_before_id,'')))
      AND NOT EXISTS(SELECT 1 FROM public.ghc_user_blocks b WHERE nullif(trim(coalesce(p_actor_id,'')),'') IS NOT NULL AND ((b.blocker_id=trim(p_actor_id) AND b.blocked_id=p.author_id) OR (b.blocker_id=p.author_id AND b.blocked_id=trim(p_actor_id))))
      AND NOT EXISTS(SELECT 1 FROM public.gh_user_mutes m WHERE m.muter_id=trim(coalesce(p_actor_id,'')) AND m.muted_id=p.author_id)
    ORDER BY p.created_at DESC,p.id::text DESC LIMIT v_limit+1
  ) q;
  RETURN jsonb_build_object('ok',true,'posts',coalesce(v_rows,'[]'::jsonb));
END; $$;

CREATE OR REPLACE FUNCTION public.gh_search_creators_v2(
  p_actor_id text, p_query text, p_limit integer DEFAULT 20,
  p_before_at timestamptz DEFAULT NULL, p_before_id text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_q text := lower(trim(coalesce(p_query,''))); v_limit integer := least(greatest(coalesce(p_limit,20),1),40); v_rows jsonb;
BEGIN
  IF length(v_q)<2 OR length(v_q)>80 THEN RETURN jsonb_build_object('ok',true,'creators','[]'::jsonb); END IF;
  v_q := replace(replace(replace(v_q,'!','!!'),'%','!%'),'_','!_');
  SELECT coalesce(jsonb_agg(row_to_json(q)::jsonb),'[]'::jsonb) INTO v_rows FROM (
    SELECT c.user_id AS "userId",coalesce(c.display_name,up.display_name,'') AS "displayName",coalesce(c.bio,up.bio,'') AS bio,
      c.tips_enabled AS "tipsEnabled",coalesce(c.updated_at,'0001-01-01 00:00:00+00'::timestamptz) AS "_cursorAt",c.user_id::text AS "_cursorId"
    FROM public.gh_creator_profiles c LEFT JOIN public.gh_user_profiles up ON up.gh_user_id=c.user_id
    WHERE c.is_enabled IS TRUE
      AND (lower(coalesce(c.display_name,'')) LIKE '%'||v_q||'%' ESCAPE '!' OR lower(coalesce(c.bio,'')) LIKE '%'||v_q||'%' ESCAPE '!' OR lower(coalesce(up.display_name,'')) LIKE '%'||v_q||'%' ESCAPE '!' OR lower(coalesce(up.username,'')) LIKE '%'||v_q||'%' ESCAPE '!')
      AND (p_before_at IS NULL OR (coalesce(c.updated_at,'0001-01-01 00:00:00+00'::timestamptz),c.user_id::text)<(p_before_at,coalesce(p_before_id,'')))
      AND NOT EXISTS(SELECT 1 FROM public.ghc_user_blocks b WHERE nullif(trim(coalesce(p_actor_id,'')),'') IS NOT NULL AND ((b.blocker_id=trim(p_actor_id) AND b.blocked_id=c.user_id) OR (b.blocker_id=c.user_id AND b.blocked_id=trim(p_actor_id))))
      AND NOT EXISTS(SELECT 1 FROM public.gh_user_mutes m WHERE m.muter_id=trim(coalesce(p_actor_id,'')) AND m.muted_id=c.user_id)
    ORDER BY coalesce(c.updated_at,'0001-01-01 00:00:00+00'::timestamptz) DESC,c.user_id::text DESC LIMIT v_limit+1
  ) q;
  RETURN jsonb_build_object('ok',true,'creators',coalesce(v_rows,'[]'::jsonb));
EXCEPTION WHEN undefined_table THEN RETURN jsonb_build_object('ok',true,'creators','[]'::jsonb);
END; $$;

REVOKE ALL ON FUNCTION public.gh_search_people_v2(text,text,integer,timestamptz,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.gh_search_posts_v2(text,text,integer,boolean,timestamptz,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.gh_search_creators_v2(text,text,integer,timestamptz,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.gh_search_people_v2(text,text,integer,timestamptz,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_search_posts_v2(text,text,integer,boolean,timestamptz,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_search_creators_v2(text,text,integer,timestamptz,text) TO service_role;

COMMENT ON FUNCTION public.gh_search_people_v2(text,text,integer,timestamptz,text) IS 'Authenticated service-role search with stable updated_at/user_id keyset; visibility and block filters remain server-side.';
COMMENT ON FUNCTION public.gh_search_posts_v2(text,text,integer,boolean,timestamptz,text) IS 'Authenticated service-role search with stable created_at/id keyset; visibility and block filters remain server-side.';
COMMENT ON FUNCTION public.gh_search_creators_v2(text,text,integer,timestamptz,text) IS 'Authenticated service-role creator search with stable updated_at/user_id keyset and bilateral block filtering.';
