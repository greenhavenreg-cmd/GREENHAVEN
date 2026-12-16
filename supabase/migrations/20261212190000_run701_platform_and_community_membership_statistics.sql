-- RUN701: privacy-safe aggregate platform/community membership history.
-- Additive only. Server-side aggregate data; never returns member identities.
CREATE INDEX IF NOT EXISTS idx_gh_user_profiles_created_at
  ON public.gh_user_profiles (created_at);
CREATE INDEX IF NOT EXISTS idx_gh_community_members_joined_at
  ON public.gh_community_members (community_id, joined_at)
  WHERE status = 'active';

CREATE OR REPLACE FUNCTION public.gh_membership_statistics(
  p_community_id text DEFAULT NULL,
  p_from timestamptz DEFAULT NULL,
  p_to timestamptz DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total bigint := 0;
  v_today bigint := 0;
  v_7d bigint := 0;
  v_30d bigint := 0;
  v_3m bigint := 0;
  v_6m bigint := 0;
  v_12m bigint := 0;
  v_range bigint := 0;
  v_first timestamptz;
  v_last timestamptz;
  v_now timestamptz := now();
BEGIN
  IF p_community_id IS NULL THEN
    SELECT count(*), min(created_at), max(created_at),
      count(*) FILTER (WHERE created_at >= date_trunc('day', v_now)),
      count(*) FILTER (WHERE created_at >= v_now - interval '7 days'),
      count(*) FILTER (WHERE created_at >= v_now - interval '30 days'),
      count(*) FILTER (WHERE created_at >= v_now - interval '3 months'),
      count(*) FILTER (WHERE created_at >= v_now - interval '6 months'),
      count(*) FILTER (WHERE created_at >= v_now - interval '12 months'),
      count(*) FILTER (WHERE (p_from IS NULL OR created_at >= p_from) AND (p_to IS NULL OR created_at < p_to))
    INTO v_total, v_first, v_last, v_today, v_7d, v_30d, v_3m, v_6m, v_12m, v_range
    FROM public.gh_user_profiles;
  ELSE
    IF NOT EXISTS (SELECT 1 FROM public.gh_communities c WHERE c.id = p_community_id AND c.deleted_at IS NULL) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
    END IF;
    SELECT count(*), min(joined_at), max(joined_at),
      count(*) FILTER (WHERE joined_at >= date_trunc('day', v_now)),
      count(*) FILTER (WHERE joined_at >= v_now - interval '7 days'),
      count(*) FILTER (WHERE joined_at >= v_now - interval '30 days'),
      count(*) FILTER (WHERE joined_at >= v_now - interval '3 months'),
      count(*) FILTER (WHERE joined_at >= v_now - interval '6 months'),
      count(*) FILTER (WHERE joined_at >= v_now - interval '12 months'),
      count(*) FILTER (WHERE (p_from IS NULL OR joined_at >= p_from) AND (p_to IS NULL OR joined_at < p_to))
    INTO v_total, v_first, v_last, v_today, v_7d, v_30d, v_3m, v_6m, v_12m, v_range
    FROM public.gh_community_members
    WHERE community_id = p_community_id AND status = 'active';
  END IF;
  RETURN jsonb_build_object(
    'ok', true, 'scope', CASE WHEN p_community_id IS NULL THEN 'platform' ELSE 'community' END,
    'communityId', p_community_id, 'total', v_total, 'today', v_today,
    'last7Days', v_7d, 'last30Days', v_30d, 'last3Months', v_3m,
    'last6Months', v_6m, 'last12Months', v_12m, 'selectedRange', v_range,
    'firstJoinedAt', v_first, 'lastJoinedAt', v_last, 'asOf', v_now,
    'historySource', CASE WHEN p_community_id IS NULL THEN 'gh_user_profiles.created_at' ELSE 'gh_community_members.joined_at' END
  );
END;
$$;
REVOKE ALL ON FUNCTION public.gh_membership_statistics(text, timestamptz, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_membership_statistics(text, timestamptz, timestamptz) TO service_role;
