-- RUN649: durable verified-purchase reviews and one-time seller responses.
-- A review is accepted only for a completed, payment-verified canonical order.
CREATE TABLE IF NOT EXISTS public.gh_marketplace_reviews (
  id text PRIMARY KEY,
  order_id text NOT NULL REFERENCES public.gh_marketplace_orders(id) ON DELETE RESTRICT,
  listing_id text NOT NULL REFERENCES public.gh_marketplace_listings(id) ON DELETE RESTRICT,
  reviewer_id text NOT NULL,
  seller_id text NOT NULL,
  idempotency_key text NOT NULL,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text text NOT NULL CHECK (length(trim(review_text)) BETWEEN 3 AND 2000),
  seller_response text,
  seller_responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT gh_marketplace_reviews_no_self CHECK (reviewer_id <> seller_id),
  CONSTRAINT gh_marketplace_reviews_seller_response_pair CHECK (
    (seller_response IS NULL AND seller_responded_at IS NULL)
    OR (seller_response IS NOT NULL AND seller_responded_at IS NOT NULL)
  ),
  CONSTRAINT gh_marketplace_reviews_order_unique UNIQUE (order_id),
  CONSTRAINT gh_marketplace_reviews_idempotency_unique UNIQUE (reviewer_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_gh_marketplace_reviews_seller_recent
  ON public.gh_marketplace_reviews (seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gh_marketplace_reviews_listing_recent
  ON public.gh_marketplace_reviews (listing_id, created_at DESC);
ALTER TABLE public.gh_marketplace_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_marketplace_reviews FROM PUBLIC, anon, authenticated;
DROP POLICY IF EXISTS gh_marketplace_reviews_no_client ON public.gh_marketplace_reviews;
CREATE POLICY gh_marketplace_reviews_no_client ON public.gh_marketplace_reviews
  FOR ALL USING (false) WITH CHECK (false);

CREATE OR REPLACE FUNCTION public.gh_marketplace_review_create(
  p_id text, p_order_id text, p_reviewer_id text, p_idempotency_key text,
  p_rating integer, p_review_text text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_order public.gh_marketplace_orders%ROWTYPE; v_existing public.gh_marketplace_reviews%ROWTYPE; v_key_existing public.gh_marketplace_reviews%ROWTYPE;
BEGIN
  IF p_id IS NULL OR length(trim(p_id)) NOT BETWEEN 1 AND 160
     OR p_order_id IS NULL OR length(trim(p_order_id)) NOT BETWEEN 1 AND 160
     OR p_reviewer_id IS NULL OR length(trim(p_reviewer_id)) NOT BETWEEN 1 AND 160
     OR p_idempotency_key IS NULL OR length(trim(p_idempotency_key)) NOT BETWEEN 8 AND 128
     OR p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5
     OR p_review_text IS NULL OR length(trim(p_review_text)) NOT BETWEEN 3 AND 2000
     OR p_review_text ~ '[[:cntrl:]]' THEN
    RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT');
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext(trim(p_reviewer_id)),hashtext('market-review:'||trim(p_order_id)));
  SELECT * INTO v_key_existing FROM public.gh_marketplace_reviews
  WHERE reviewer_id=trim(p_reviewer_id) AND idempotency_key=trim(p_idempotency_key);
  IF FOUND THEN
    IF v_key_existing.order_id=trim(p_order_id) AND v_key_existing.rating=p_rating AND v_key_existing.review_text=trim(p_review_text) THEN
      RETURN jsonb_build_object('ok',true,'duplicate',true,'reviewId',v_key_existing.id);
    END IF;
    RETURN jsonb_build_object('ok',false,'error','IDEMPOTENCY_CONFLICT');
  END IF;
  SELECT * INTO v_existing FROM public.gh_marketplace_reviews WHERE order_id=trim(p_order_id);
  IF FOUND THEN
    IF v_existing.reviewer_id=trim(p_reviewer_id)
       AND v_existing.rating=p_rating AND v_existing.review_text=trim(p_review_text) THEN
      RETURN jsonb_build_object('ok',true,'duplicate',true,'reviewId',v_existing.id);
    END IF;
    RETURN jsonb_build_object('ok',false,'error','ORDER_ALREADY_REVIEWED');
  END IF;
  SELECT * INTO v_order FROM public.gh_marketplace_orders WHERE id=trim(p_order_id) FOR SHARE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','ORDER_NOT_FOUND'); END IF;
  IF v_order.buyer_id<>trim(p_reviewer_id) THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  IF v_order.seller_id=trim(p_reviewer_id) THEN RETURN jsonb_build_object('ok',false,'error','SELF_REVIEW_NOT_ALLOWED'); END IF;
  IF v_order.status<>'completed' OR v_order.payment_status<>'verified' THEN
    RETURN jsonb_build_object('ok',false,'error','ORDER_NOT_REVIEWABLE');
  END IF;
  INSERT INTO public.gh_marketplace_reviews(id,order_id,listing_id,reviewer_id,seller_id,idempotency_key,rating,review_text)
  VALUES(trim(p_id),v_order.id,v_order.listing_id,trim(p_reviewer_id),v_order.seller_id,trim(p_idempotency_key),p_rating,trim(p_review_text));
  RETURN jsonb_build_object('ok',true,'duplicate',false,'reviewId',trim(p_id));
EXCEPTION WHEN unique_violation THEN
  RETURN jsonb_build_object('ok',false,'error','ORDER_ALREADY_REVIEWED');
END; $$;

CREATE OR REPLACE FUNCTION public.gh_marketplace_review_seller_response(
  p_review_id text, p_seller_id text, p_response text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_review public.gh_marketplace_reviews%ROWTYPE;
BEGIN
  IF p_review_id IS NULL OR length(trim(p_review_id)) NOT BETWEEN 1 AND 160
     OR p_seller_id IS NULL OR length(trim(p_seller_id)) NOT BETWEEN 1 AND 160
     OR p_response IS NULL OR length(trim(p_response)) NOT BETWEEN 3 AND 1000
     OR p_response ~ '[[:cntrl:]]' THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF;
  SELECT * INTO v_review FROM public.gh_marketplace_reviews WHERE id=trim(p_review_id) FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','REVIEW_NOT_FOUND'); END IF;
  IF v_review.seller_id<>trim(p_seller_id) THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
  IF v_review.seller_response IS NOT NULL THEN
    IF v_review.seller_response=trim(p_response) THEN RETURN jsonb_build_object('ok',true,'duplicate',true); END IF;
    RETURN jsonb_build_object('ok',false,'error','RESPONSE_ALREADY_SET');
  END IF;
  UPDATE public.gh_marketplace_reviews SET seller_response=trim(p_response),seller_responded_at=now() WHERE id=v_review.id;
  RETURN jsonb_build_object('ok',true,'duplicate',false);
END; $$;

CREATE OR REPLACE FUNCTION public.gh_marketplace_reviews_for_seller(
  p_seller_id text, p_limit integer DEFAULT 30
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_rows jsonb; v_count bigint; v_average numeric;
BEGIN
  IF p_seller_id IS NULL OR length(trim(p_seller_id)) NOT BETWEEN 1 AND 160 THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF;
  SELECT count(*),round(avg(rating)::numeric,2) INTO v_count,v_average FROM public.gh_marketplace_reviews WHERE seller_id=trim(p_seller_id);
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id',q.id,'orderId',q.order_id,'listingId',q.listing_id,'rating',q.rating,'text',q.review_text,
    'sellerResponse',q.seller_response,'createdAt',extract(epoch FROM q.created_at)*1000,
    'sellerRespondedAt',CASE WHEN q.seller_responded_at IS NULL THEN NULL ELSE extract(epoch FROM q.seller_responded_at)*1000 END
  ) ORDER BY q.created_at DESC),'[]'::jsonb) INTO v_rows
  FROM (SELECT id,order_id,listing_id,rating,review_text,seller_response,created_at,seller_responded_at
    FROM public.gh_marketplace_reviews WHERE seller_id=trim(p_seller_id)
    ORDER BY created_at DESC LIMIT LEAST(50,GREATEST(1,COALESCE(p_limit,30)))) q;
  RETURN jsonb_build_object('ok',true,'reviews',v_rows,'count',v_count,'averageRating',COALESCE(v_average,0));
END; $$;

REVOKE ALL ON FUNCTION public.gh_marketplace_review_create(text,text,text,text,integer,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_review_seller_response(text,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_reviews_for_seller(text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gh_marketplace_review_create(text,text,text,text,integer,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_marketplace_review_seller_response(text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.gh_marketplace_reviews_for_seller(text,integer) TO service_role;
COMMENT ON TABLE public.gh_marketplace_reviews IS 'Verified purchase reviews; only completed payment-verified orders may be reviewed, with one review per order and a single seller response.';
