-- RUN616: one Community membership, one chat access decision.
-- Members policy inherits access from active Community membership. Approval
-- policy remains explicit and owner-reviewed. Membership loss revokes access.
CREATE OR REPLACE FUNCTION public.gh_community_chat_sync_membership()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE v_community public.gh_communities%ROWTYPE; v_uid text := NEW.gh_user_id;
BEGIN
  SELECT * INTO v_community FROM public.gh_communities
  WHERE id = NEW.community_id AND deleted_at IS NULL;
  IF NOT FOUND OR NOT v_community.chat_enabled OR v_community.conversation_id IS NULL THEN RETURN NEW; END IF;
  IF NEW.status = 'active' AND (v_community.chat_privacy = 'members' OR v_community.created_by = v_uid) THEN
    INSERT INTO public.gh_conversation_members(conversation_id, gh_user_id, role, left_at)
    VALUES(v_community.conversation_id, v_uid, CASE WHEN NEW.role = 'owner' OR v_community.created_by = v_uid THEN 'owner' ELSE 'member' END, NULL)
    ON CONFLICT(conversation_id, gh_user_id) DO UPDATE SET role = EXCLUDED.role, left_at = NULL;
    INSERT INTO public.gh_community_chat_requests(community_id, gh_user_id, status, requested_at, decided_at, decided_by)
    VALUES(v_community.id, v_uid, 'approved', now(), now(), CASE WHEN v_community.created_by = v_uid THEN v_uid ELSE NULL END)
    ON CONFLICT(community_id, gh_user_id) DO UPDATE SET status = 'approved', decided_at = now(), decided_by = EXCLUDED.decided_by;
  ELSIF NEW.status <> 'active' THEN
    UPDATE public.gh_conversation_members SET left_at = COALESCE(left_at, now())
    WHERE conversation_id = v_community.conversation_id AND gh_user_id = v_uid AND left_at IS NULL;
    UPDATE public.gh_community_chat_requests SET status = 'cancelled', decided_at = now(), decided_by = v_uid
    WHERE community_id = v_community.id AND gh_user_id = v_uid AND status IN ('pending','approved');
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS gh_community_chat_membership_sync ON public.gh_community_members;
CREATE TRIGGER gh_community_chat_membership_sync AFTER INSERT OR UPDATE ON public.gh_community_members
FOR EACH ROW EXECUTE FUNCTION public.gh_community_chat_sync_membership();

CREATE OR REPLACE FUNCTION public.gh_community_chat_create(p_community_id text, p_owner_id text, p_chat_privacy text DEFAULT 'members')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE c public.gh_communities%ROWTYPE; v_priv text := CASE WHEN p_chat_privacy = 'approval' THEN 'approval' ELSE 'members' END;
BEGIN
  SELECT * INTO c FROM public.gh_communities WHERE id = trim(p_community_id) AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND'); END IF;
  IF c.created_by <> trim(p_owner_id) THEN RETURN jsonb_build_object('ok', false, 'error', 'OWNER_ONLY'); END IF;
  INSERT INTO public.gh_conversations(id, kind, title, created_by, updated_at)
  VALUES(c.id, 'community', left(c.name, 120), trim(p_owner_id), now())
  ON CONFLICT(id) DO UPDATE SET kind = 'community', title = EXCLUDED.title, updated_at = now();
  UPDATE public.gh_communities SET chat_enabled = true, chat_privacy = v_priv, conversation_id = c.id, updated_at = now() WHERE id = c.id;
  INSERT INTO public.gh_conversation_members(conversation_id, gh_user_id, role, left_at)
  VALUES(c.id, trim(p_owner_id), 'owner', NULL)
  ON CONFLICT(conversation_id, gh_user_id) DO UPDATE SET role = 'owner', left_at = NULL;
  INSERT INTO public.gh_community_chat_requests(community_id, gh_user_id, status, requested_at, decided_at, decided_by)
  VALUES(c.id, trim(p_owner_id), 'approved', now(), now(), trim(p_owner_id))
  ON CONFLICT(community_id, gh_user_id) DO UPDATE SET status = 'approved', decided_at = now(), decided_by = trim(p_owner_id);
  IF v_priv = 'members' THEN
    INSERT INTO public.gh_conversation_members(conversation_id, gh_user_id, role, left_at)
    SELECT c.id, m.gh_user_id, CASE WHEN m.role = 'owner' THEN 'owner' ELSE 'member' END, NULL
    FROM public.gh_community_members m WHERE m.community_id = c.id AND m.status = 'active'
    ON CONFLICT(conversation_id, gh_user_id) DO UPDATE SET left_at = NULL;
    INSERT INTO public.gh_community_chat_requests(community_id, gh_user_id, status, requested_at, decided_at, decided_by)
    SELECT c.id, m.gh_user_id, 'approved', now(), now(), NULL
    FROM public.gh_community_members m WHERE m.community_id = c.id AND m.status = 'active'
    ON CONFLICT(community_id, gh_user_id) DO UPDATE SET status = 'approved', decided_at = now(), decided_by = NULL;
  END IF;
  RETURN jsonb_build_object('ok', true, 'status', 'created', 'privacy', v_priv, 'conversationId', c.id);
END; $$;

-- Backfill current active members of existing Members-policy chats.
INSERT INTO public.gh_conversation_members(conversation_id, gh_user_id, role, left_at)
SELECT c.conversation_id, m.gh_user_id, CASE WHEN m.role = 'owner' OR c.created_by = m.gh_user_id THEN 'owner' ELSE 'member' END, NULL
FROM public.gh_communities c JOIN public.gh_community_members m ON m.community_id = c.id AND m.status = 'active'
WHERE c.deleted_at IS NULL AND c.chat_enabled = true AND c.chat_privacy = 'members' AND c.conversation_id IS NOT NULL
ON CONFLICT(conversation_id, gh_user_id) DO UPDATE SET left_at = NULL;
INSERT INTO public.gh_community_chat_requests(community_id, gh_user_id, status, requested_at, decided_at, decided_by)
SELECT c.id, m.gh_user_id, 'approved', now(), now(), NULL
FROM public.gh_communities c JOIN public.gh_community_members m ON m.community_id = c.id AND m.status = 'active'
WHERE c.deleted_at IS NULL AND c.chat_enabled = true AND c.chat_privacy = 'members'
ON CONFLICT(community_id, gh_user_id) DO UPDATE SET status = 'approved', decided_at = now(), decided_by = NULL;
REVOKE ALL ON FUNCTION public.gh_community_chat_sync_membership() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gh_community_chat_create(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_community_chat_create(text, text, text) TO service_role;
COMMENT ON FUNCTION public.gh_community_chat_create(text, text, text) IS 'Owner-created Community Chat. Members policy automatically includes active Community members; approval policy retains explicit owner review.';
