-- RUN644: complete durable lifecycle controls for community announcements,
-- events, resources, and moderation review. All client access remains RPC-only.


-- Correct NULL-role authorization semantics in pre-existing Community RPCs.
CREATE OR REPLACE FUNCTION public.gh_community_announcement_create(p_community_id text,p_actor_id text,p_title text,p_content text,p_type text DEFAULT 'info',p_pinned boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE role text; v_id text := 'ann_'||replace(gen_random_uuid()::text,'-',''); rec public.gh_community_announcements%ROWTYPE;
BEGIN
  role:=public.gh_community_platform_role(p_community_id,p_actor_id);
  IF coalesce(role,'') NOT IN ('owner','admin','moderator') THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  IF length(trim(p_title))=0 OR length(trim(p_title))>160 OR length(trim(p_content))=0 OR length(p_content)>10000 THEN RETURN jsonb_build_object('ok',false,'error','INVALID'); END IF;
  IF p_type NOT IN ('info','important','celebration','maintenance') THEN RETURN jsonb_build_object('ok',false,'error','INVALID_TYPE'); END IF;
  INSERT INTO public.gh_community_announcements(id,community_id,author_id,title,content,announcement_type,pinned) VALUES(v_id,p_community_id,p_actor_id,trim(p_title),trim(p_content),p_type,p_pinned) RETURNING * INTO rec;
  INSERT INTO public.gh_community_moderation_log(id,community_id,actor_id,action,target_type,target_id,metadata) VALUES('mlog_'||replace(gen_random_uuid()::text,'-',''),p_community_id,p_actor_id,'announcement','announcement',rec.id,jsonb_build_object('title',rec.title));
  PERFORM public.gh_notification_event_append('community_announcement:'||rec.id||':'||m.gh_user_id,m.gh_user_id,p_actor_id,'community.announcement.created','community',p_community_id,NULL,NULL,jsonb_build_object('announcementId',rec.id,'title',rec.title)) FROM public.gh_community_members m WHERE m.community_id=p_community_id AND m.status='active' AND m.gh_user_id<>p_actor_id;
  RETURN jsonb_build_object('ok',true,'announcement',jsonb_build_object('id',rec.id,'communityId',rec.community_id,'authorId',rec.author_id,'title',rec.title,'content',rec.content,'type',rec.announcement_type,'pinned',rec.pinned,'createdAt',extract(epoch FROM rec.created_at)*1000));
END; $$;

CREATE OR REPLACE FUNCTION public.gh_community_event_create(p_community_id text,p_actor_id text,p_title text,p_description text,p_starts_at timestamptz,p_ends_at timestamptz,p_location text DEFAULT NULL,p_virtual_link text DEFAULT NULL,p_category text DEFAULT 'meeting')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE role text; v_id text := 'evt_'||replace(gen_random_uuid()::text,'-',''); rec public.gh_community_events%ROWTYPE;
BEGIN
  role:=public.gh_community_platform_role(p_community_id,p_actor_id);
  IF coalesce(role,'') NOT IN ('owner','admin','moderator') THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  IF length(trim(p_title))=0 OR length(trim(p_title))>160 OR p_ends_at<=p_starts_at THEN RETURN jsonb_build_object('ok',false,'error','INVALID'); END IF;
  IF p_category NOT IN ('meeting','social','workshop','discussion','celebration') THEN RETURN jsonb_build_object('ok',false,'error','INVALID_CATEGORY'); END IF;
  INSERT INTO public.gh_community_events(id,community_id,creator_id,title,description,starts_at,ends_at,location,virtual_link,category) VALUES(v_id,p_community_id,p_actor_id,trim(p_title),left(coalesce(p_description,''),10000),p_starts_at,p_ends_at,NULLIF(left(coalesce(p_location,''),500),''),NULLIF(left(coalesce(p_virtual_link,''),2000),''),p_category) RETURNING * INTO rec;
  INSERT INTO public.gh_community_event_rsvps(event_id,user_id,status) VALUES(rec.id,p_actor_id,'going');
  INSERT INTO public.gh_community_moderation_log(id,community_id,actor_id,action,target_type,target_id,metadata) VALUES('mlog_'||replace(gen_random_uuid()::text,'-',''),p_community_id,p_actor_id,'event','event',rec.id,'{}'::jsonb);
  PERFORM public.gh_notification_event_append('community_event:'||rec.id||':'||m.gh_user_id,m.gh_user_id,p_actor_id,'community.event.created','community',p_community_id,NULL,NULL,jsonb_build_object('eventId',rec.id,'title',rec.title)) FROM public.gh_community_members m WHERE m.community_id=p_community_id AND m.status='active' AND m.gh_user_id<>p_actor_id;
  RETURN jsonb_build_object('ok',true,'event',jsonb_build_object('id',rec.id,'groupId',rec.community_id,'creatorId',rec.creator_id,'title',rec.title,'description',rec.description,'startsAt',extract(epoch FROM rec.starts_at)*1000,'endsAt',extract(epoch FROM rec.ends_at)*1000,'status',rec.status,'location',rec.location,'virtualLink',rec.virtual_link,'category',rec.category,'attendees',jsonb_build_array(p_actor_id),'rsvpStatus','going'));
END; $$;

CREATE OR REPLACE FUNCTION public.gh_community_event_rsvp(p_event_id text,p_actor_id text,p_status text DEFAULT 'going')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE e public.gh_community_events%ROWTYPE; member_status text; count_going integer;
BEGIN
  SELECT * INTO e FROM public.gh_community_events WHERE id=p_event_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
  SELECT status INTO member_status FROM public.gh_community_members WHERE community_id=e.community_id AND gh_user_id=p_actor_id;
  IF member_status IS DISTINCT FROM 'active' THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  IF p_status NOT IN ('going','maybe','declined') THEN RETURN jsonb_build_object('ok',false,'error','INVALID_STATUS'); END IF;
  INSERT INTO public.gh_community_event_rsvps(event_id,user_id,status) VALUES(p_event_id,p_actor_id,p_status) ON CONFLICT(event_id,user_id) DO UPDATE SET status=EXCLUDED.status,updated_at=now();
  SELECT count(*) INTO count_going FROM public.gh_community_event_rsvps WHERE event_id=p_event_id AND status='going';
  RETURN jsonb_build_object('ok',true,'status',p_status,'rsvpCount',count_going);
END; $$;

CREATE OR REPLACE FUNCTION public.gh_community_resource_upsert(p_community_id text,p_actor_id text,p_id text,p_title text,p_description text,p_type text,p_url text DEFAULT NULL,p_content text DEFAULT NULL,p_sort_order integer DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE role text; v_id text:=coalesce(nullif(trim(p_id),''),'res_'||replace(gen_random_uuid()::text,'-','')); rec public.gh_community_resources%ROWTYPE;
BEGIN
  role:=public.gh_community_platform_role(p_community_id,p_actor_id);
  IF coalesce(role,'') NOT IN ('owner','admin','moderator') THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  IF length(trim(p_title))=0 OR length(trim(p_title))>180 OR p_type NOT IN ('document','link','guide','template','media') OR (nullif(trim(coalesce(p_url,'')),'') IS NULL AND nullif(trim(coalesce(p_content,'')),'') IS NULL) THEN RETURN jsonb_build_object('ok',false,'error','INVALID'); END IF;
  INSERT INTO public.gh_community_resources(id,community_id,uploaded_by,title,description,resource_type,url,content,sort_order) VALUES(v_id,p_community_id,p_actor_id,trim(p_title),left(coalesce(p_description,''),2000),p_type,NULLIF(trim(p_url),''),NULLIF(trim(p_content),''),greatest(0,p_sort_order)) ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title,description=EXCLUDED.description,resource_type=EXCLUDED.resource_type,url=EXCLUDED.url,content=EXCLUDED.content,sort_order=EXCLUDED.sort_order,updated_at=now() WHERE gh_community_resources.community_id=p_community_id;
  SELECT * INTO rec FROM public.gh_community_resources WHERE id=v_id;
  IF rec.id IS NULL OR rec.community_id IS DISTINCT FROM p_community_id THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
  INSERT INTO public.gh_community_moderation_log(id,community_id,actor_id,action,target_type,target_id,metadata) VALUES('mlog_'||replace(gen_random_uuid()::text,'-',''),p_community_id,p_actor_id,'resource','resource',v_id,jsonb_build_object('title',rec.title));
  RETURN jsonb_build_object('ok',true,'resource',jsonb_build_object('id',rec.id,'groupId',rec.community_id,'title',rec.title,'description',rec.description,'resourceType',rec.resource_type,'url',rec.url,'content',rec.content,'uploadedBy',rec.uploaded_by,'uploadedAt',extract(epoch FROM rec.created_at)*1000,'order',rec.sort_order,'pinned',rec.pinned));
END; $$;

CREATE OR REPLACE FUNCTION public.gh_community_report_resolve(p_community_id text,p_actor_id text,p_report_id text,p_status text,p_resolution_note text DEFAULT '')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE role text; reporter text;
BEGIN
  role:=public.gh_community_platform_role(p_community_id,p_actor_id);
  IF coalesce(role,'') NOT IN ('owner','admin','moderator') THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  IF p_status NOT IN ('reviewing','resolved','dismissed') THEN RETURN jsonb_build_object('ok',false,'error','INVALID_STATUS'); END IF;
  UPDATE public.gh_community_reports SET status=p_status,resolution_note=left(coalesce(p_resolution_note,''),2000),resolved_by=p_actor_id,resolved_at=CASE WHEN p_status IN ('resolved','dismissed') THEN now() ELSE NULL END WHERE id=p_report_id AND community_id=p_community_id RETURNING reporter_id INTO reporter;
  IF reporter IS NULL THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
  INSERT INTO public.gh_community_moderation_log(id,community_id,actor_id,action,target_type,target_id,metadata) VALUES('mlog_'||replace(gen_random_uuid()::text,'-',''),p_community_id,p_actor_id,'report','report',p_report_id,jsonb_build_object('status',p_status));
  RETURN jsonb_build_object('ok',true,'status',p_status);
END; $$;

CREATE OR REPLACE FUNCTION public.gh_community_member_remove(p_community_id text,p_actor_id text,p_target_id text,p_ban boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE ar text; tr text;
BEGIN
  ar:=public.gh_community_platform_role(p_community_id,p_actor_id);
  IF coalesce(ar,'') NOT IN ('owner','admin','moderator') THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  SELECT role INTO tr FROM public.gh_community_members WHERE community_id=p_community_id AND gh_user_id=p_target_id;
  IF tr IS NULL THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
  IF tr='owner' OR p_target_id=p_actor_id THEN RETURN jsonb_build_object('ok',false,'error','CANNOT_REMOVE'); END IF;
  IF ar='moderator' AND tr IN ('admin','moderator') THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  UPDATE public.gh_community_members SET status=CASE WHEN p_ban THEN 'banned' ELSE 'left' END WHERE community_id=p_community_id AND gh_user_id=p_target_id;
  UPDATE public.gh_communities SET member_count=(SELECT count(*) FROM public.gh_community_members WHERE community_id=p_community_id AND status='active'),updated_at=now() WHERE id=p_community_id;
  INSERT INTO public.gh_community_moderation_log(id,community_id,actor_id,action,target_type,target_id,metadata) VALUES('mlog_'||replace(gen_random_uuid()::text,'-',''),p_community_id,p_actor_id,CASE WHEN p_ban THEN 'ban_member' ELSE 'remove_member' END,'member',p_target_id,'{}'::jsonb);
  RETURN jsonb_build_object('ok',true,'status',CASE WHEN p_ban THEN 'banned' ELSE 'left' END);
END; $$;


CREATE OR REPLACE FUNCTION public.gh_community_moderation_inbox(
  p_community_id text, p_actor_id text, p_limit integer DEFAULT 50
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_role text; v_reports jsonb; v_actions jsonb; v_banned jsonb; v_cancelled jsonb;
BEGIN
  v_role := public.gh_community_platform_role(p_community_id,p_actor_id);
  IF coalesce(v_role,'') NOT IN ('owner','admin','moderator') THEN
    RETURN jsonb_build_object('ok',false,'error','FORBIDDEN');
  END IF;
  SELECT COALESCE(jsonb_agg(x.row_data ORDER BY x.created_at DESC),'[]'::jsonb) INTO v_reports
  FROM (
    SELECT jsonb_build_object('id',r.id,'targetType',r.target_type,'targetId',r.target_id,
      'reason',r.reason,'note',r.note,'status',r.status,'createdAt',extract(epoch FROM r.created_at)*1000,
      'reporterId',r.reporter_id,'resolutionNote',r.resolution_note) AS row_data, r.created_at
    FROM public.gh_community_reports r
    WHERE r.community_id=p_community_id AND r.status IN ('open','reviewing')
    ORDER BY r.created_at DESC LIMIT greatest(1,least(coalesce(p_limit,50),100))
  ) x;
  SELECT COALESCE(jsonb_agg(x.row_data ORDER BY x.created_at DESC),'[]'::jsonb) INTO v_actions
  FROM (
    SELECT jsonb_build_object('id',l.id,'actorId',l.actor_id,'action',l.action,
      'targetType',l.target_type,'targetId',l.target_id,'metadata',l.metadata,
      'createdAt',extract(epoch FROM l.created_at)*1000) AS row_data, l.created_at
    FROM public.gh_community_moderation_log l
    WHERE l.community_id=p_community_id
    ORDER BY l.created_at DESC LIMIT greatest(1,least(coalesce(p_limit,50),100))
  ) x;
  SELECT COALESCE(jsonb_agg(jsonb_build_object('userId',m.gh_user_id,'role',m.role,'status',m.status,
    'joinedAt',extract(epoch FROM m.joined_at)*1000)),'[]'::jsonb) INTO v_banned
  FROM (SELECT gh_user_id,role,status,joined_at FROM public.gh_community_members WHERE community_id=p_community_id AND status='banned' ORDER BY joined_at DESC LIMIT 100) m;
  SELECT COALESCE(jsonb_agg(x.payload ORDER BY x.starts_at DESC),'[]'::jsonb) INTO v_cancelled
  FROM (
    SELECT jsonb_build_object('id',e.id,'groupId',e.community_id,'creatorId',e.creator_id,
      'title',e.title,'description',e.description,'startsAt',extract(epoch FROM e.starts_at)*1000,
      'endsAt',extract(epoch FROM e.ends_at)*1000,'status',e.status,'location',e.location,
      'virtualLink',e.virtual_link,'category',e.category,'attendees','[]'::jsonb) AS payload,
      e.starts_at
    FROM public.gh_community_events e
    WHERE e.community_id=p_community_id AND e.status='cancelled'
    ORDER BY e.starts_at DESC LIMIT 50
  ) x;
  RETURN jsonb_build_object('ok',true,'role',v_role,'reports',v_reports,'actions',v_actions,
    'bannedMembers',v_banned,'cancelledEvents',v_cancelled);
END; $$;

CREATE OR REPLACE FUNCTION public.gh_community_announcement_mutate(
  p_community_id text,p_actor_id text,p_announcement_id text,p_action text,
  p_title text DEFAULT NULL,p_content text DEFAULT NULL,p_type text DEFAULT NULL,p_pinned boolean DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_role text; rec public.gh_community_announcements%ROWTYPE;
BEGIN
  v_role:=public.gh_community_platform_role(p_community_id,p_actor_id);
  IF coalesce(v_role,'') NOT IN ('owner','admin','moderator') THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  SELECT * INTO rec FROM public.gh_community_announcements WHERE id=p_announcement_id AND community_id=p_community_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
  IF p_action='delete' THEN
    DELETE FROM public.gh_community_announcements WHERE id=rec.id;
  ELSIF p_action IN ('update','pin','unpin') THEN
    IF p_action='update' AND (nullif(trim(coalesce(p_title,'')),'') IS NULL OR length(p_title)>160 OR nullif(trim(coalesce(p_content,'')),'') IS NULL OR length(p_content)>10000 OR coalesce(p_type,rec.announcement_type) NOT IN ('info','important','celebration','maintenance')) THEN
      RETURN jsonb_build_object('ok',false,'error','INVALID');
    END IF;
    UPDATE public.gh_community_announcements SET
      title=CASE WHEN p_action='update' THEN trim(p_title) ELSE title END,
      content=CASE WHEN p_action='update' THEN trim(p_content) ELSE content END,
      announcement_type=CASE WHEN p_action='update' THEN coalesce(p_type,announcement_type) ELSE announcement_type END,
      pinned=CASE WHEN p_action='pin' THEN true WHEN p_action='unpin' THEN false ELSE coalesce(p_pinned,pinned) END,
      updated_at=now() WHERE id=rec.id RETURNING * INTO rec;
  ELSE RETURN jsonb_build_object('ok',false,'error','INVALID_ACTION'); END IF;
  INSERT INTO public.gh_community_moderation_log(id,community_id,actor_id,action,target_type,target_id,metadata)
  VALUES('mlog_'||replace(gen_random_uuid()::text,'-',''),p_community_id,p_actor_id,'announcement','announcement',p_announcement_id,jsonb_build_object('operation',p_action));
  RETURN jsonb_build_object('ok',true,'action',p_action,'announcementId',p_announcement_id);
END; $$;

CREATE OR REPLACE FUNCTION public.gh_community_event_mutate(
  p_community_id text,p_actor_id text,p_event_id text,p_action text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_role text; v_creator text; v_status text;
BEGIN
  v_role:=public.gh_community_platform_role(p_community_id,p_actor_id);
  SELECT creator_id,status INTO v_creator,v_status FROM public.gh_community_events WHERE id=p_event_id AND community_id=p_community_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
  IF p_action='delete' THEN
    IF coalesce(v_role,'') NOT IN ('owner','admin') AND v_creator<>p_actor_id THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
    UPDATE public.gh_community_events SET status='cancelled',updated_at=now() WHERE id=p_event_id;
  ELSIF p_action='restore' THEN
    IF coalesce(v_role,'') NOT IN ('owner','admin') THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
    IF v_status<>'cancelled' THEN RETURN jsonb_build_object('ok',false,'error','NOT_CANCELLED'); END IF;
    UPDATE public.gh_community_events SET status='scheduled',updated_at=now() WHERE id=p_event_id AND ends_at>now();
    IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','EVENT_ENDED'); END IF;
  ELSE RETURN jsonb_build_object('ok',false,'error','INVALID_ACTION'); END IF;
  INSERT INTO public.gh_community_moderation_log(id,community_id,actor_id,action,target_type,target_id,metadata)
  VALUES('mlog_'||replace(gen_random_uuid()::text,'-',''),p_community_id,p_actor_id,'event','event',p_event_id,jsonb_build_object('operation',p_action));
  RETURN jsonb_build_object('ok',true,'status',CASE WHEN p_action='delete' THEN 'cancelled' ELSE 'scheduled' END);
END; $$;

CREATE OR REPLACE FUNCTION public.gh_community_resource_mutate(
  p_community_id text,p_actor_id text,p_resource_id text,p_action text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_role text; v_uploader text;
BEGIN
  v_role:=public.gh_community_platform_role(p_community_id,p_actor_id);
  SELECT uploaded_by INTO v_uploader FROM public.gh_community_resources WHERE id=p_resource_id AND community_id=p_community_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','NOT_FOUND'); END IF;
  IF p_action='delete' THEN
    IF coalesce(v_role,'') NOT IN ('owner','admin','moderator') AND v_uploader<>p_actor_id THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
    DELETE FROM public.gh_community_resources WHERE id=p_resource_id;
  ELSIF p_action IN ('pin','unpin') THEN
    IF coalesce(v_role,'') NOT IN ('owner','admin','moderator') THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
    UPDATE public.gh_community_resources SET pinned=(p_action='pin'),updated_at=now() WHERE id=p_resource_id;
  ELSE RETURN jsonb_build_object('ok',false,'error','INVALID_ACTION'); END IF;
  INSERT INTO public.gh_community_moderation_log(id,community_id,actor_id,action,target_type,target_id,metadata)
  VALUES('mlog_'||replace(gen_random_uuid()::text,'-',''),p_community_id,p_actor_id,'resource','resource',p_resource_id,jsonb_build_object('operation',p_action));
  RETURN jsonb_build_object('ok',true,'action',p_action,'resourceId',p_resource_id);
END; $$;

REVOKE ALL ON FUNCTION public.gh_community_moderation_inbox(text,text,integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_community_announcement_mutate(text,text,text,text,text,text,text,boolean) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_community_event_mutate(text,text,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_community_resource_mutate(text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_community_moderation_inbox(text,text,integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_community_announcement_mutate(text,text,text,text,text,text,text,boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_community_event_mutate(text,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_community_resource_mutate(text,text,text,text) TO service_role;
