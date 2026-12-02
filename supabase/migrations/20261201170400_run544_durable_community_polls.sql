-- RUN544: durable Community-scoped polls.
-- Community poll creation and voting are atomic, membership-gated and service-role only.
-- Existing gh_posts / gh_polls / gh_poll_votes remain the canonical storage.

-- Cover the list and aggregate-vote access paths without changing existing rows.
CREATE INDEX IF NOT EXISTS idx_gh_polls_post_created
  ON public.gh_polls (post_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gh_poll_votes_poll_option
  ON public.gh_poll_votes (poll_id, option_id);

CREATE OR REPLACE FUNCTION public.gh_community_poll_create(
  p_community_id text,
  p_actor_id text,
  p_post_id text,
  p_poll_id text,
  p_author_name text,
  p_author_photo text,
  p_question text,
  p_options jsonb,
  p_closes_at timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_role text;
  v_status text;
  v_community_name text;
  v_option_count integer;
BEGIN
  IF COALESCE(p_community_id, '') = '' OR COALESCE(p_actor_id, '') = ''
     OR COALESCE(p_post_id, '') = '' OR COALESCE(p_poll_id, '') = ''
     OR COALESCE(btrim(p_question), '') = '' OR length(p_question) > 500 OR p_question ~ '[[:cntrl:]]'
     OR COALESCE(btrim(p_author_name), '') = '' OR length(p_author_name) > 120
     OR length(COALESCE(p_author_photo, '')) > 2000
     OR COALESCE(jsonb_typeof(p_options), '') <> 'array' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_INPUT');
  END IF;

  v_option_count := jsonb_array_length(p_options);
  IF v_option_count < 2 OR v_option_count > 8
     OR EXISTS (
       SELECT 1 FROM jsonb_array_elements(p_options) AS item(value)
       WHERE COALESCE(btrim(item.value->>'id'), '') = ''
          OR length(item.value->>'id') > 40
          OR COALESCE(btrim(item.value->>'text'), '') = ''
          OR length(item.value->>'text') > 120
          OR (item.value->>'text') ~ '[[:cntrl:]]'
     )
     OR (SELECT count(DISTINCT item.value->>'id') FROM jsonb_array_elements(p_options) AS item(value)) <> v_option_count THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_OPTIONS');
  END IF;

  IF p_closes_at IS NOT NULL AND (p_closes_at < now() + interval '1 hour' OR p_closes_at > now() + interval '30 days') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_CLOSE_TIME');
  END IF;

  SELECT role, status INTO v_role, v_status
  FROM public.gh_community_members
  WHERE community_id = p_community_id AND gh_user_id = p_actor_id
  FOR SHARE;
  IF NOT FOUND OR v_status <> 'active' OR v_status IN ('pending', 'banned', 'left') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_A_MEMBER');
  END IF;

  SELECT name INTO v_community_name
  FROM public.gh_communities
  WHERE id = p_community_id AND deleted_at IS NULL
  FOR SHARE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'COMMUNITY_NOT_FOUND');
  END IF;

  INSERT INTO public.gh_posts (
    id, author_id, author_name, author_photo, content, visibility,
    community_id, community_name, content_type
  ) VALUES (
    p_post_id, p_actor_id, p_author_name, COALESCE(p_author_photo, ''),
    btrim(p_question), 'public', p_community_id, v_community_name, 'poll'
  );

  INSERT INTO public.gh_polls (id, post_id, author_id, question, options, closes_at)
  VALUES (p_poll_id, p_post_id, p_actor_id, btrim(p_question), p_options, p_closes_at);

  RETURN jsonb_build_object(
    'ok', true,
    'poll', jsonb_build_object(
      'id', p_poll_id,
      'postId', p_post_id,
      'groupId', p_community_id,
      'creatorId', p_actor_id,
      'question', btrim(p_question),
      'options', p_options,
      'status', CASE WHEN p_closes_at IS NULL OR p_closes_at > now() THEN 'active' ELSE 'closed' END,
      'createdAt', floor(extract(epoch FROM now()) * 1000)::bigint,
      'closesAt', CASE WHEN p_closes_at IS NULL THEN 0 ELSE floor(extract(epoch FROM p_closes_at) * 1000)::bigint END,
      'multipleChoice', false,
      'results', jsonb_build_object('totalVotes', 0)
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.gh_community_poll_list(
  p_community_id text,
  p_viewer_id text,
  p_limit integer DEFAULT 20
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_status text;
  v_polls jsonb;
BEGIN
  SELECT status INTO v_status
  FROM public.gh_community_members
  WHERE community_id = p_community_id AND gh_user_id = p_viewer_id;
  IF NOT FOUND OR v_status <> 'active' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', q.id,
    'postId', q.post_id,
    'groupId', p_community_id,
    'creatorId', q.author_id,
    'question', q.question,
    'options', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', opt.value->>'id',
        'text', opt.value->>'text',
        'votes', (SELECT count(*) FROM public.gh_poll_votes vote WHERE vote.poll_id = q.id AND vote.option_id = opt.value->>'id')
      ) ORDER BY opt.ordinality), '[]'::jsonb)
      FROM jsonb_array_elements(q.options) WITH ORDINALITY AS opt(value, ordinality)
    ),
    'status', CASE WHEN q.closes_at IS NOT NULL AND q.closes_at <= now() THEN 'closed' ELSE 'active' END,
    'createdAt', floor(extract(epoch FROM q.created_at) * 1000)::bigint,
    'closesAt', CASE WHEN q.closes_at IS NULL THEN 0 ELSE floor(extract(epoch FROM q.closes_at) * 1000)::bigint END,
    'multipleChoice', false,
    'votedOptionId', (SELECT vote.option_id FROM public.gh_poll_votes vote WHERE vote.poll_id = q.id AND vote.user_id = p_viewer_id LIMIT 1),
    'results', jsonb_build_object('totalVotes', (SELECT count(*) FROM public.gh_poll_votes vote WHERE vote.poll_id = q.id))
  ) ORDER BY q.created_at DESC), '[]'::jsonb)
  INTO v_polls
  FROM (
    SELECT poll.id, poll.post_id, poll.author_id, poll.question, poll.options, poll.closes_at, poll.created_at
    FROM public.gh_polls poll
    JOIN public.gh_posts post ON post.id = poll.post_id
    JOIN public.gh_communities community ON community.id = post.community_id AND community.deleted_at IS NULL
    WHERE post.community_id = p_community_id
      AND post.deleted_at IS NULL
    ORDER BY poll.created_at DESC, poll.id DESC
    LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 20), 50))
  ) q;

  RETURN jsonb_build_object('ok', true, 'polls', v_polls);
END;
$$;

CREATE OR REPLACE FUNCTION public.gh_community_poll_vote(
  p_community_id text,
  p_poll_id text,
  p_user_id text,
  p_option_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_status text;
  v_options jsonb;
  v_closes_at timestamptz;
  v_rows integer;
BEGIN
  SELECT status INTO v_status
  FROM public.gh_community_members
  WHERE community_id = p_community_id AND gh_user_id = p_user_id
  FOR SHARE;
  IF NOT FOUND OR v_status <> 'active' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'FORBIDDEN');
  END IF;

  SELECT poll.options, poll.closes_at INTO v_options, v_closes_at
  FROM public.gh_polls poll
  JOIN public.gh_posts post ON post.id = poll.post_id
  JOIN public.gh_communities community ON community.id = post.community_id AND community.deleted_at IS NULL
  WHERE poll.id = p_poll_id AND post.community_id = p_community_id AND post.deleted_at IS NULL
  FOR UPDATE OF poll;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  END IF;
  IF v_closes_at IS NOT NULL AND v_closes_at <= now() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'POLL_CLOSED');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_options) AS option_row(value)
    WHERE option_row.value->>'id' = p_option_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_OPTION');
  END IF;

  INSERT INTO public.gh_poll_votes (poll_id, user_id, option_id)
  VALUES (p_poll_id, p_user_id, p_option_id)
  ON CONFLICT (poll_id, user_id) DO NOTHING;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'ALREADY_VOTED');
  END IF;
  RETURN jsonb_build_object('ok', true, 'durable', true);
END;
$$;

REVOKE ALL ON FUNCTION public.gh_community_poll_create(text, text, text, text, text, text, text, jsonb, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gh_community_poll_list(text, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gh_community_poll_vote(text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_community_poll_create(text, text, text, text, text, text, text, jsonb, timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_community_poll_list(text, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_community_poll_vote(text, text, text, text) TO service_role;

COMMENT ON FUNCTION public.gh_community_poll_create(text, text, text, text, text, text, text, jsonb, timestamptz) IS
  'Atomically creates a community-scoped post and single-choice poll for an active member.';
COMMENT ON FUNCTION public.gh_community_poll_list(text, text, integer) IS
  'Lists bounded polls for the active member of one community with aggregate votes and viewer vote state.';
COMMENT ON FUNCTION public.gh_community_poll_vote(text, text, text, text) IS
  'Records one active-member vote on a valid option of an open poll belonging to the specified community.';
