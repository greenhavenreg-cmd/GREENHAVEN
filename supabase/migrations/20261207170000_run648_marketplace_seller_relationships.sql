-- RUN648: durable buyer-to-seller follow relationships.
-- Additive, account-scoped, service-role RPC boundary; no wallet or order mutations.
CREATE TABLE IF NOT EXISTS public.gh_marketplace_seller_follows (
  follower_id text NOT NULL CHECK (length(trim(follower_id)) BETWEEN 1 AND 160),
  seller_id text NOT NULL CHECK (length(trim(seller_id)) BETWEEN 1 AND 160),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, seller_id),
  CONSTRAINT gh_marketplace_no_self_follow CHECK (follower_id <> seller_id)
);
CREATE INDEX IF NOT EXISTS idx_gh_marketplace_seller_follows_seller
  ON public.gh_marketplace_seller_follows (seller_id, created_at DESC);
ALTER TABLE public.gh_marketplace_seller_follows ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_marketplace_seller_follows FROM PUBLIC, anon, authenticated;
DROP POLICY IF EXISTS gh_marketplace_seller_follows_no_client ON public.gh_marketplace_seller_follows;
CREATE POLICY gh_marketplace_seller_follows_no_client
  ON public.gh_marketplace_seller_follows FOR ALL USING (false) WITH CHECK (false);

CREATE OR REPLACE FUNCTION public.gh_marketplace_seller_follow_set(
  p_follower_id text, p_seller_id text, p_follow boolean
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_followers bigint; v_following boolean;
BEGIN
  IF p_follower_id IS NULL OR p_seller_id IS NULL
     OR length(trim(p_follower_id)) NOT BETWEEN 1 AND 160
     OR length(trim(p_seller_id)) NOT BETWEEN 1 AND 160
     OR p_follower_id = p_seller_id OR p_follow IS NULL THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.gh_marketplace_listings l
    WHERE l.seller_id = trim(p_seller_id) AND l.status IN ('active','paused')
  ) THEN
    RETURN jsonb_build_object('ok',false,'error','SELLER_NOT_FOUND');
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext(trim(p_follower_id)), hashtext('market-seller-follow:'||trim(p_seller_id)));
  IF p_follow THEN
    INSERT INTO public.gh_marketplace_seller_follows(follower_id,seller_id)
    VALUES(trim(p_follower_id),trim(p_seller_id)) ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.gh_marketplace_seller_follows
    WHERE follower_id=trim(p_follower_id) AND seller_id=trim(p_seller_id);
  END IF;
  SELECT EXISTS (
    SELECT 1 FROM public.gh_marketplace_seller_follows
    WHERE follower_id=trim(p_follower_id) AND seller_id=trim(p_seller_id)
  ) INTO v_following;
  SELECT count(*) INTO v_followers FROM public.gh_marketplace_seller_follows
  WHERE seller_id=trim(p_seller_id);
  RETURN jsonb_build_object('ok',true,'following',v_following,'followerCount',v_followers,'sellerId',trim(p_seller_id));
END; $$;

CREATE OR REPLACE FUNCTION public.gh_marketplace_seller_follow_status(
  p_follower_id text, p_seller_id text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_following boolean; v_followers bigint;
BEGIN
  IF p_follower_id IS NULL OR p_seller_id IS NULL
     OR length(trim(p_follower_id)) NOT BETWEEN 1 AND 160
     OR length(trim(p_seller_id)) NOT BETWEEN 1 AND 160 THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.gh_marketplace_listings l WHERE l.seller_id=trim(p_seller_id) AND l.status IN ('active','paused')) THEN
    RETURN jsonb_build_object('ok',false,'error','SELLER_NOT_FOUND');
  END IF;
  SELECT EXISTS (SELECT 1 FROM public.gh_marketplace_seller_follows f WHERE f.follower_id=trim(p_follower_id) AND f.seller_id=trim(p_seller_id)),
         (SELECT count(*) FROM public.gh_marketplace_seller_follows f WHERE f.seller_id=trim(p_seller_id))
    INTO v_following,v_followers;
  RETURN jsonb_build_object('ok',true,'following',v_following,'followerCount',v_followers,'sellerId',trim(p_seller_id));
END; $$;

CREATE OR REPLACE FUNCTION public.gh_marketplace_seller_following_list(
  p_follower_id text, p_limit integer DEFAULT 50
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_rows jsonb;
BEGIN
  IF p_follower_id IS NULL OR length(trim(p_follower_id)) NOT BETWEEN 1 AND 160 THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT');
  END IF;
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'sellerId',f.seller_id,'followedAt',extract(epoch FROM f.created_at)*1000,
    'activeListingCount',(SELECT count(*) FROM public.gh_marketplace_listings l WHERE l.seller_id=f.seller_id AND l.status='active')
  ) ORDER BY f.created_at DESC),'[]'::jsonb)
  INTO v_rows
  FROM (SELECT seller_id,created_at FROM public.gh_marketplace_seller_follows WHERE follower_id=trim(p_follower_id) ORDER BY created_at DESC LIMIT LEAST(100,GREATEST(1,COALESCE(p_limit,50)))) f;
  RETURN jsonb_build_object('ok',true,'following',v_rows);
END; $$;

REVOKE ALL ON FUNCTION public.gh_marketplace_seller_follow_set(text,text,boolean) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_seller_follow_status(text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_seller_following_list(text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_marketplace_seller_follow_set(text,text,boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_marketplace_seller_follow_status(text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_marketplace_seller_following_list(text,integer) TO service_role;
COMMENT ON TABLE public.gh_marketplace_seller_follows IS 'Durable buyer-to-seller storefront subscriptions; never grants purchase, payout, or account permissions.';

-- Buyer/seller product questions: durable public listing Q&A, separate from private order chat.
CREATE TABLE IF NOT EXISTS public.gh_marketplace_listing_questions (
  id text PRIMARY KEY,
  listing_id text NOT NULL REFERENCES public.gh_marketplace_listings(id) ON DELETE RESTRICT,
  buyer_id text NOT NULL,
  seller_id text NOT NULL,
  idempotency_key text NOT NULL,
  question text NOT NULL CHECK (length(trim(question)) BETWEEN 8 AND 1000),
  answer text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','answered','hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz,
  CONSTRAINT gh_marketplace_question_not_self CHECK (buyer_id <> seller_id),
  CONSTRAINT gh_marketplace_question_answer_state CHECK (
    (status='answered' AND answer IS NOT NULL AND answered_at IS NOT NULL)
    OR (status IN ('open','hidden'))
  ),
  UNIQUE (buyer_id, listing_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_gh_marketplace_questions_listing
  ON public.gh_marketplace_listing_questions (listing_id, created_at DESC)
  WHERE status <> 'hidden';
CREATE INDEX IF NOT EXISTS idx_gh_marketplace_questions_seller_open
  ON public.gh_marketplace_listing_questions (seller_id, created_at ASC)
  WHERE status='open';
ALTER TABLE public.gh_marketplace_listing_questions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_marketplace_listing_questions FROM PUBLIC, anon, authenticated;
DROP POLICY IF EXISTS gh_marketplace_listing_questions_no_client ON public.gh_marketplace_listing_questions;
CREATE POLICY gh_marketplace_listing_questions_no_client
  ON public.gh_marketplace_listing_questions FOR ALL USING (false) WITH CHECK (false);

CREATE OR REPLACE FUNCTION public.gh_marketplace_listing_questions_list(
  p_listing_id text, p_limit integer DEFAULT 30
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_rows jsonb;
BEGIN
  IF p_listing_id IS NULL OR length(trim(p_listing_id)) NOT BETWEEN 1 AND 160 THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_LISTING_ID');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.gh_marketplace_listings l WHERE l.id=trim(p_listing_id) AND l.status IN ('active','paused')) THEN
    RETURN jsonb_build_object('ok',false,'error','LISTING_NOT_FOUND');
  END IF;
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',q.id,'question',q.question,'answer',q.answer,'status',q.status,
    'createdAt',extract(epoch FROM q.created_at)*1000,
    'answeredAt',CASE WHEN q.answered_at IS NULL THEN NULL ELSE extract(epoch FROM q.answered_at)*1000 END
  ) ORDER BY q.created_at DESC),'[]'::jsonb)
  INTO v_rows FROM (
    SELECT id,question,answer,status,created_at,answered_at
    FROM public.gh_marketplace_listing_questions
    WHERE listing_id=trim(p_listing_id) AND status <> 'hidden'
    ORDER BY created_at DESC LIMIT LEAST(50,GREATEST(1,COALESCE(p_limit,30)))
  ) q;
  RETURN jsonb_build_object('ok',true,'questions',v_rows);
END; $$;

CREATE OR REPLACE FUNCTION public.gh_marketplace_listing_question_create(
  p_id text, p_listing_id text, p_buyer_id text, p_idempotency_key text, p_question text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_listing public.gh_marketplace_listings%ROWTYPE; v_existing public.gh_marketplace_listing_questions%ROWTYPE;
BEGIN
  IF p_id IS NULL OR length(trim(p_id)) NOT BETWEEN 1 AND 160
     OR p_listing_id IS NULL OR length(trim(p_listing_id)) NOT BETWEEN 1 AND 160
     OR p_buyer_id IS NULL OR length(trim(p_buyer_id)) NOT BETWEEN 1 AND 160
     OR p_idempotency_key IS NULL OR length(trim(p_idempotency_key)) NOT BETWEEN 8 AND 128
     OR p_question IS NULL OR length(trim(p_question)) NOT BETWEEN 8 AND 1000
     OR p_question ~ '[[:cntrl:]]' THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT');
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext(trim(p_buyer_id)),hashtext('market-question:'||trim(p_listing_id)||':'||trim(p_idempotency_key)));
  SELECT * INTO v_existing FROM public.gh_marketplace_listing_questions
  WHERE buyer_id=trim(p_buyer_id) AND listing_id=trim(p_listing_id) AND idempotency_key=trim(p_idempotency_key);
  IF FOUND THEN
    IF v_existing.question<>trim(p_question) THEN RETURN jsonb_build_object('ok',false,'error','IDEMPOTENCY_CONFLICT'); END IF;
    RETURN jsonb_build_object('ok',true,'duplicate',true,'questionId',v_existing.id,'status',v_existing.status);
  END IF;
  SELECT * INTO v_listing FROM public.gh_marketplace_listings WHERE id=trim(p_listing_id) AND status='active' FOR SHARE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','LISTING_NOT_AVAILABLE'); END IF;
  IF v_listing.seller_id=trim(p_buyer_id) THEN RETURN jsonb_build_object('ok',false,'error','CANNOT_QUESTION_OWN_LISTING'); END IF;
  INSERT INTO public.gh_marketplace_listing_questions(id,listing_id,buyer_id,seller_id,idempotency_key,question)
  VALUES(trim(p_id),trim(p_listing_id),trim(p_buyer_id),v_listing.seller_id,trim(p_idempotency_key),trim(p_question));
  RETURN jsonb_build_object('ok',true,'duplicate',false,'questionId',trim(p_id),'status','open');
END; $$;

CREATE OR REPLACE FUNCTION public.gh_marketplace_listing_question_answer(
  p_question_id text, p_listing_id text, p_seller_id text, p_answer text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_question public.gh_marketplace_listing_questions%ROWTYPE;
BEGIN
  IF p_question_id IS NULL OR length(trim(p_question_id)) NOT BETWEEN 1 AND 160
     OR p_listing_id IS NULL OR length(trim(p_listing_id)) NOT BETWEEN 1 AND 160
     OR p_seller_id IS NULL OR length(trim(p_seller_id)) NOT BETWEEN 1 AND 160
     OR p_answer IS NULL OR length(trim(p_answer)) NOT BETWEEN 2 AND 1000
     OR p_answer ~ '[[:cntrl:]]' THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT');
  END IF;
  SELECT * INTO v_question FROM public.gh_marketplace_listing_questions WHERE id=trim(p_question_id) FOR UPDATE;
  IF NOT FOUND OR v_question.status='hidden' OR v_question.listing_id<>trim(p_listing_id) THEN RETURN jsonb_build_object('ok',false,'error','QUESTION_NOT_FOUND'); END IF;
  IF v_question.seller_id<>trim(p_seller_id) THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  IF v_question.status='answered' THEN
    IF v_question.answer=trim(p_answer) THEN RETURN jsonb_build_object('ok',true,'duplicate',true,'status','answered'); END IF;
    RETURN jsonb_build_object('ok',false,'error','ANSWER_ALREADY_SET');
  END IF;
  UPDATE public.gh_marketplace_listing_questions SET answer=trim(p_answer),status='answered',answered_at=now()
  WHERE id=v_question.id AND status='open';
  RETURN jsonb_build_object('ok',true,'duplicate',false,'status','answered');
END; $$;

REVOKE ALL ON FUNCTION public.gh_marketplace_listing_questions_list(text,integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_listing_question_create(text,text,text,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_listing_question_answer(text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_marketplace_listing_questions_list(text,integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_marketplace_listing_question_create(text,text,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_marketplace_listing_question_answer(text,text,text,text) TO service_role;
COMMENT ON TABLE public.gh_marketplace_listing_questions IS 'Public buyer questions and seller answers for marketplace listings; private order discussions remain in order conversations.';
