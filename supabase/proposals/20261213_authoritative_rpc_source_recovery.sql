-- RUN728 authoritative RPC source recovery proposal — 2026-12-13.
-- SOURCE-ONLY: this file is deliberately under supabase/proposals/ and is NOT an
-- approved migration. Do not rename into supabase/migrations or apply to Mainnet.
--
-- gh_call_incoming_for_user(text): recovered from the canonical Testnet live
-- catalog jhlsjnmfpakvibuuoygx. pg_get_functiondef SHA-256:
-- 151c94d3fb3a6b837289c0a492da897fec2248c20c64b7e75f12d545ab43f13b
-- It returns {ok, call} and matches app/api/messaging/calls/route.ts.
-- Mainnet's same-named RPC is DIFFERENT (returns {ok, calls}) and is not copied.
--
-- gh_discovery_candidates(text,integer,timestamptz,text,text): recovered from
-- canonical Mainnet live catalog zvxymzwahfafeuyxvpzz. pg_get_functiondef SHA-256:
-- ba2f5510b058ade0de864ca39c1090ddc7cd84644d3daaaf825608ec65e8c6ab
-- It is absent from Testnet. Its 25 referenced columns were verified present in
-- both projects; it returns the TABLE rowset expected by the current route.
--
-- Both definitions are SECURITY DEFINER, fixed search_path, and service_role
-- only in the authoritative catalog. This proposal preserves those controls.
-- Before any Testnet application: run disposable PostgreSQL 17 acceptance for
-- privacy, matches-only, block/mute/pass/follow/connection suppression, cursor,
-- query bounds, ACL, and response shape. No Mainnet changes are authorized.

CREATE OR REPLACE FUNCTION public.gh_call_incoming_for_user(p_actor_id text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $function$
DECLARE v_call jsonb;
BEGIN
  IF p_actor_id IS NULL OR length(trim(p_actor_id))=0 OR length(p_actor_id)>180 THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_USER');
  END IF;
  SELECT pg_catalog.to_jsonb(c) INTO v_call
  FROM public.gh_call_sessions c
  WHERE c.callee_id=p_actor_id AND c.status='ringing' AND c.expires_at>pg_catalog.now()
    AND EXISTS(SELECT 1 FROM public.gh_conversation_members m WHERE m.conversation_id=c.conversation_id AND m.gh_user_id=c.caller_id AND m.left_at IS NULL)
    AND EXISTS(SELECT 1 FROM public.gh_conversation_members m WHERE m.conversation_id=c.conversation_id AND m.gh_user_id=c.callee_id AND m.left_at IS NULL)
    AND NOT EXISTS(SELECT 1 FROM public.ghc_user_blocks b WHERE (b.blocker_id=c.caller_id AND b.blocked_id=c.callee_id) OR (b.blocker_id=c.callee_id AND b.blocked_id=c.caller_id))
  ORDER BY c.created_at DESC LIMIT 1;
  RETURN jsonb_build_object('ok',true,'call',v_call);
END;
$function$;
REVOKE ALL ON FUNCTION public.gh_call_incoming_for_user(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_call_incoming_for_user(text) TO service_role;

CREATE OR REPLACE FUNCTION public.gh_discovery_candidates(
  p_actor_id text,
  p_limit integer DEFAULT 30,
  p_before_updated_at timestamptz DEFAULT NULL,
  p_before_user_id text DEFAULT NULL,
  p_query text DEFAULT NULL
)
RETURNS TABLE(
  gh_user_id text,
  display_name text,
  username text,
  bio text,
  photos jsonb,
  city text,
  country text,
  interests jsonb,
  profile_payload jsonb,
  onboarded boolean,
  updated_at timestamptz
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $function$
DECLARE
  uid text := trim(COALESCE(p_actor_id,''));
  lim integer := LEAST(GREATEST(COALESCE(p_limit,30),1),40);
  q text := lower(trim(COALESCE(p_query,'')));
BEGIN
  IF uid='' THEN RETURN; END IF;
  RETURN QUERY
  SELECT p.gh_user_id,p.display_name,p.username,p.bio,p.photos,p.city,p.country,p.interests,p.profile_payload,p.onboarded,p.updated_at
  FROM public.gh_user_profiles p
  WHERE p.onboarded=true
    AND p.gh_user_id<>uid
    AND (q='' OR lower(COALESCE(p.display_name,'')||' '||COALESCE(p.username,'')||' '||COALESCE(p.bio,'')) LIKE '%'||q||'%')
    AND (p_before_updated_at IS NULL OR (p.updated_at,p.gh_user_id)<(p_before_updated_at,COALESCE(p_before_user_id,'')))
    AND lower(COALESCE(p.profile_payload->'privacySettings'->>'profileVisibility',p.profile_payload->'privacy'->>'profileVisibility',p.profile_payload->>'profileVisibility','everyone')) NOT IN ('hidden','private','no-one','no_one')
    AND lower(COALESCE(p.profile_payload->'privacySettings'->>'whoCanDiscover',p.profile_payload->'privacy'->>'whoCanDiscover',p.profile_payload->>'whoCanDiscover','everyone')) NOT IN ('hidden','private','no-one','no_one')
    AND (lower(COALESCE(p.profile_payload->'privacySettings'->>'profileVisibility',p.profile_payload->'privacy'->>'profileVisibility',p.profile_payload->>'profileVisibility','everyone'))<>'matches-only' OR (EXISTS(SELECT 1 FROM public.ghc_match_signals a WHERE a.from_user_id=uid AND a.to_user_id=p.gh_user_id AND a.signal='like') AND EXISTS(SELECT 1 FROM public.ghc_match_signals b WHERE b.from_user_id=p.gh_user_id AND b.to_user_id=uid AND b.signal='like')))
    AND (lower(COALESCE(p.profile_payload->'privacySettings'->>'whoCanDiscover',p.profile_payload->'privacy'->>'whoCanDiscover',p.profile_payload->>'whoCanDiscover','everyone'))<>'matches-only' OR (EXISTS(SELECT 1 FROM public.ghc_match_signals a WHERE a.from_user_id=uid AND a.to_user_id=p.gh_user_id AND a.signal='like') AND EXISTS(SELECT 1 FROM public.ghc_match_signals b WHERE b.from_user_id=p.gh_user_id AND b.to_user_id=uid AND b.signal='like')))
    AND NOT EXISTS(SELECT 1 FROM public.ghc_user_blocks b WHERE (b.blocker_id=uid AND b.blocked_id=p.gh_user_id) OR (b.blocker_id=p.gh_user_id AND b.blocked_id=uid))
    AND NOT EXISTS(SELECT 1 FROM public.gh_user_mutes m WHERE m.muter_id=uid AND m.muted_id=p.gh_user_id)
    AND NOT EXISTS(SELECT 1 FROM public.ghc_match_signals s WHERE s.from_user_id=uid AND s.to_user_id=p.gh_user_id AND s.signal='pass')
    AND NOT EXISTS(SELECT 1 FROM public.gh_follows f WHERE f.follower_id=uid AND f.following_id=p.gh_user_id)
    AND NOT EXISTS(SELECT 1 FROM public.ghc_connection_contexts c WHERE c.user_a=LEAST(uid,p.gh_user_id) AND c.user_b=GREATEST(uid,p.gh_user_id))
    AND NOT EXISTS(SELECT 1 FROM public.ghc_connection_requests r WHERE r.status='pending' AND ((r.from_user_id=uid AND r.to_user_id=p.gh_user_id) OR (r.from_user_id=p.gh_user_id AND r.to_user_id=uid)))
  ORDER BY p.updated_at DESC,p.gh_user_id DESC
  LIMIT lim;
END;
$function$;
REVOKE ALL ON FUNCTION public.gh_discovery_candidates(text,integer,timestamptz,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_discovery_candidates(text,integer,timestamptz,text,text) TO service_role;
