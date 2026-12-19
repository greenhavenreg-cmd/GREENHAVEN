-- RUN650: negotiated offers, buyer protection cases, seller storefront profile,
-- and auditable checkout-group recovery. All writes are service-role RPC only.

ALTER TABLE public.gh_marketplace_orders
  ADD COLUMN IF NOT EXISTS negotiated_offer_id text;
CREATE INDEX IF NOT EXISTS idx_gh_market_orders_negotiated_offer
  ON public.gh_marketplace_orders(negotiated_offer_id) WHERE negotiated_offer_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.gh_marketplace_offers (
  id text PRIMARY KEY,
  listing_id text NOT NULL REFERENCES public.gh_marketplace_listings(id) ON DELETE RESTRICT,
  variant_id text REFERENCES public.gh_marketplace_variants(id) ON DELETE RESTRICT,
  buyer_id text NOT NULL,
  seller_id text NOT NULL,
  currency text NOT NULL CHECK (currency IN ('GHC','PI')),
  listing_price numeric(18,8) NOT NULL CHECK (listing_price > 0),
  offered_price numeric(18,8) NOT NULL CHECK (offered_price > 0),
  counter_price numeric(18,8),
  status text NOT NULL CHECK (status IN ('pending','countered','accepted','rejected','withdrawn','expired','converted')),
  buyer_message text NOT NULL DEFAULT '',
  seller_message text NOT NULL DEFAULT '',
  idempotency_key text NOT NULL,
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  converted_order_id text REFERENCES public.gh_marketplace_orders(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (buyer_id <> seller_id),
  CHECK (offered_price <= listing_price),
  CHECK (counter_price IS NULL OR (counter_price > 0 AND counter_price <= listing_price)),
  UNIQUE (buyer_id,idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_gh_market_offers_buyer_recent ON public.gh_marketplace_offers(buyer_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gh_market_offers_seller_inbox ON public.gh_marketplace_offers(seller_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gh_market_offers_listing_active ON public.gh_marketplace_offers(listing_id,status,expires_at);
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='gh_marketplace_orders_negotiated_offer_fk') THEN ALTER TABLE public.gh_marketplace_orders ADD CONSTRAINT gh_marketplace_orders_negotiated_offer_fk FOREIGN KEY (negotiated_offer_id) REFERENCES public.gh_marketplace_offers(id) ON DELETE RESTRICT; END IF; END $$;
ALTER TABLE public.gh_marketplace_offers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_marketplace_offers FROM PUBLIC,anon,authenticated;
DROP POLICY IF EXISTS gh_marketplace_offers_no_client ON public.gh_marketplace_offers;
CREATE POLICY gh_marketplace_offers_no_client ON public.gh_marketplace_offers FOR ALL USING(false) WITH CHECK(false);

CREATE TABLE IF NOT EXISTS public.gh_marketplace_storefronts (
  seller_id text PRIMARY KEY,
  display_name text NOT NULL CHECK(length(trim(display_name)) BETWEEN 1 AND 100),
  bio text NOT NULL DEFAULT '' CHECK(length(bio) <= 1200),
  logo_url text,
  banner_url text,
  policies jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(jsonb_typeof(policies)='object'),
  contact_preferences jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(jsonb_typeof(contact_preferences)='object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.gh_marketplace_storefronts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_marketplace_storefronts FROM PUBLIC,anon,authenticated;
DROP POLICY IF EXISTS gh_marketplace_storefronts_no_client ON public.gh_marketplace_storefronts;
CREATE POLICY gh_marketplace_storefronts_no_client ON public.gh_marketplace_storefronts FOR ALL USING(false) WITH CHECK(false);

CREATE TABLE IF NOT EXISTS public.gh_marketplace_return_cases (
  id text PRIMARY KEY,
  order_id text NOT NULL UNIQUE REFERENCES public.gh_marketplace_orders(id) ON DELETE RESTRICT,
  buyer_id text NOT NULL,
  seller_id text NOT NULL,
  reason_code text NOT NULL CHECK(reason_code IN ('not_as_described','damaged','not_received','wrong_item','service_issue','other')),
  buyer_description text NOT NULL CHECK(length(trim(buyer_description)) BETWEEN 10 AND 2000),
  status text NOT NULL CHECK(status IN ('requested','approved','rejected','item_received','refund_pending','refunded','closed')),
  seller_response text NOT NULL DEFAULT '',
  resolution_note text NOT NULL DEFAULT '',
  idempotency_key text NOT NULL,
  requested_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  CHECK(buyer_id<>seller_id),
  UNIQUE(buyer_id,idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_gh_market_returns_seller ON public.gh_marketplace_return_cases(seller_id,status,requested_at DESC);
ALTER TABLE public.gh_marketplace_return_cases ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_marketplace_return_cases FROM PUBLIC,anon,authenticated;
DROP POLICY IF EXISTS gh_marketplace_return_cases_no_client ON public.gh_marketplace_return_cases;
CREATE POLICY gh_marketplace_return_cases_no_client ON public.gh_marketplace_return_cases FOR ALL USING(false) WITH CHECK(false);

CREATE TABLE IF NOT EXISTS public.gh_marketplace_checkout_groups (
  id text PRIMARY KEY,
  buyer_id text NOT NULL,
  idempotency_key text NOT NULL,
  currency text NOT NULL CHECK(currency IN ('GHC','PI')),
  status text NOT NULL CHECK(status IN ('assembling','ready','partially_paid','completed','cancelled','recovery_required')),
  order_ids jsonb NOT NULL DEFAULT '[]'::jsonb CHECK(jsonb_typeof(order_ids)='array' AND jsonb_array_length(order_ids)<=20),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(buyer_id,idempotency_key)
);
ALTER TABLE public.gh_marketplace_checkout_groups ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.gh_marketplace_checkout_groups FROM PUBLIC,anon,authenticated;
DROP POLICY IF EXISTS gh_marketplace_checkout_groups_no_client ON public.gh_marketplace_checkout_groups;
CREATE POLICY gh_marketplace_checkout_groups_no_client ON public.gh_marketplace_checkout_groups FOR ALL USING(false) WITH CHECK(false);

CREATE OR REPLACE FUNCTION public.gh_marketplace_offer_create(p_id text,p_listing_id text,p_variant_id text,p_buyer_id text,p_price numeric,p_message text,p_key text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE l public.gh_marketplace_listings%ROWTYPE; v public.gh_marketplace_variants%ROWTYPE; o public.gh_marketplace_offers%ROWTYPE; v_snapshot numeric(18,8); v_currency text;
BEGIN
 IF length(trim(coalesce(p_id,''))) NOT BETWEEN 1 AND 160 OR length(trim(coalesce(p_listing_id,''))) NOT BETWEEN 1 AND 160
 OR length(trim(coalesce(p_buyer_id,''))) NOT BETWEEN 1 AND 160 OR length(trim(coalesce(p_key,''))) NOT BETWEEN 8 AND 128
 OR p_price IS NULL OR p_price<=0 OR p_price>1000000 OR length(coalesce(p_message,''))>500 THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF;
 PERFORM pg_advisory_xact_lock(hashtext(p_buyer_id),hashtext('market-offer:'||p_key));
 SELECT * INTO o FROM public.gh_marketplace_offers WHERE buyer_id=p_buyer_id AND idempotency_key=p_key;
 IF FOUND THEN IF o.listing_id=p_listing_id AND o.variant_id IS NOT DISTINCT FROM NULLIF(trim(coalesce(p_variant_id,'')),'') AND o.offered_price=p_price AND o.buyer_message=coalesce(trim(p_message),'') THEN RETURN jsonb_build_object('ok',true,'duplicate',true,'offer',to_jsonb(o)); END IF; RETURN jsonb_build_object('ok',false,'error','IDEMPOTENCY_CONFLICT'); END IF;
 SELECT * INTO l FROM public.gh_marketplace_listings WHERE id=p_listing_id FOR SHARE;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','LISTING_NOT_FOUND'); END IF;
 IF l.status<>'active' THEN RETURN jsonb_build_object('ok',false,'error','LISTING_UNAVAILABLE'); END IF;
 IF l.seller_id=p_buyer_id THEN RETURN jsonb_build_object('ok',false,'error','CANNOT_OFFER_OWN'); END IF;
 IF NULLIF(trim(coalesce(p_variant_id,'')),'') IS NOT NULL THEN
  SELECT * INTO v FROM public.gh_marketplace_variants WHERE id=trim(p_variant_id) AND listing_id=l.id FOR SHARE;
  IF NOT FOUND OR NOT v.active THEN RETURN jsonb_build_object('ok',false,'error','VARIANT_UNAVAILABLE'); END IF;
  IF v.seller_id<>l.seller_id OR upper(v.currency)<>upper(l.currency) THEN RETURN jsonb_build_object('ok',false,'error','UNSUPPORTED_CURRENCY'); END IF;
  v_snapshot:=v.price; v_currency:=upper(v.currency);
 ELSE
  IF EXISTS(SELECT 1 FROM public.gh_marketplace_variants WHERE listing_id=l.id AND active=true) THEN RETURN jsonb_build_object('ok',false,'error','VARIANT_SELECTION_REQUIRED'); END IF;
  v_snapshot:=l.price; v_currency:=upper(l.currency);
 END IF;
 IF v_currency NOT IN ('GHC','PI') OR v_snapshot<=0 OR p_price>v_snapshot THEN RETURN jsonb_build_object('ok',false,'error','INVALID_OFFER_PRICE'); END IF;
 INSERT INTO public.gh_marketplace_offers(id,listing_id,variant_id,buyer_id,seller_id,currency,listing_price,offered_price,status,buyer_message,idempotency_key,expires_at)
 VALUES(p_id,l.id,NULLIF(trim(coalesce(p_variant_id,'')),''),p_buyer_id,l.seller_id,v_currency,v_snapshot,p_price,'pending',trim(coalesce(p_message,'')),p_key,now()+interval '48 hours') RETURNING * INTO o;
 RETURN jsonb_build_object('ok',true,'duplicate',false,'offer',to_jsonb(o));
END; $$;

CREATE OR REPLACE FUNCTION public.gh_marketplace_offer_respond(p_offer_id text,p_actor_id text,p_action text,p_price numeric,p_message text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.gh_marketplace_offers%ROWTYPE; a text:=lower(trim(coalesce(p_action,'')));
BEGIN
 SELECT * INTO o FROM public.gh_marketplace_offers WHERE id=p_offer_id FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','OFFER_NOT_FOUND'); END IF;
 IF o.expires_at<=now() AND o.status IN ('pending','countered','accepted') THEN UPDATE public.gh_marketplace_offers SET status='expired',updated_at=now() WHERE id=o.id; RETURN jsonb_build_object('ok',false,'error','OFFER_EXPIRED'); END IF;
 IF a='accept' AND o.seller_id=p_actor_id AND o.status='accepted' THEN RETURN jsonb_build_object('ok',true,'duplicate',true,'offer',to_jsonb(o)); END IF;
 IF a='reject' AND o.seller_id=p_actor_id AND o.status='rejected' AND o.seller_message=left(trim(coalesce(p_message,'')),500) THEN RETURN jsonb_build_object('ok',true,'duplicate',true,'offer',to_jsonb(o)); END IF;
 IF a='counter' AND o.seller_id=p_actor_id AND o.status='countered' AND o.counter_price=p_price AND o.seller_message=left(trim(coalesce(p_message,'')),500) THEN RETURN jsonb_build_object('ok',true,'duplicate',true,'offer',to_jsonb(o)); END IF;
 IF a='withdraw' AND o.buyer_id=p_actor_id AND o.status='withdrawn' THEN RETURN jsonb_build_object('ok',true,'duplicate',true,'offer',to_jsonb(o)); END IF;
 IF a='accept_counter' AND o.buyer_id=p_actor_id AND o.status='accepted' AND o.counter_price IS NULL THEN RETURN jsonb_build_object('ok',true,'duplicate',true,'offer',to_jsonb(o)); END IF;
 IF a='withdraw' THEN
  IF o.buyer_id<>p_actor_id OR o.status NOT IN ('pending','countered') THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN_OR_INVALID_STATE'); END IF;
  UPDATE public.gh_marketplace_offers SET status='withdrawn',updated_at=now() WHERE id=o.id;
 ELSIF a IN ('accept','reject','counter') THEN
  IF o.seller_id<>p_actor_id OR o.status<>'pending' THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN_OR_INVALID_STATE'); END IF;
  IF a='counter' THEN IF p_price IS NULL OR p_price<=0 OR p_price>o.listing_price THEN RETURN jsonb_build_object('ok',false,'error','INVALID_COUNTER_PRICE'); END IF;
   UPDATE public.gh_marketplace_offers SET status='countered',counter_price=p_price,seller_message=left(trim(coalesce(p_message,'')),500),expires_at=now()+interval '24 hours',updated_at=now() WHERE id=o.id;
  ELSIF a='accept' THEN UPDATE public.gh_marketplace_offers SET status='accepted',accepted_at=now(),expires_at=now()+interval '24 hours',updated_at=now() WHERE id=o.id;
  ELSE UPDATE public.gh_marketplace_offers SET status='rejected',seller_message=left(trim(coalesce(p_message,'')),500),updated_at=now() WHERE id=o.id; END IF;
 ELSIF a='accept_counter' THEN
  IF o.buyer_id<>p_actor_id OR o.status<>'countered' OR o.counter_price IS NULL THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN_OR_INVALID_STATE'); END IF;
  UPDATE public.gh_marketplace_offers SET offered_price=counter_price,counter_price=NULL,status='accepted',accepted_at=now(),expires_at=now()+interval '24 hours',updated_at=now() WHERE id=o.id;
 ELSE RETURN jsonb_build_object('ok',false,'error','INVALID_ACTION'); END IF;
 SELECT * INTO o FROM public.gh_marketplace_offers WHERE id=p_offer_id;
 RETURN jsonb_build_object('ok',true,'offer',to_jsonb(o));
END; $$;

-- Converts an accepted offer into a reserved order atomically. The accepted
-- amount is sourced only from the locked offer row; client price is never read.
CREATE OR REPLACE FUNCTION public.gh_marketplace_order_create_from_offer(p_order_id text,p_offer_id text,p_buyer_id text,p_key text,p_quantity integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.gh_marketplace_offers%ROWTYPE; l public.gh_marketplace_listings%ROWTYPE; v public.gh_marketplace_variants%ROWTYPE; r public.gh_marketplace_orders%ROWTYPE; old public.gh_marketplace_orders%ROWTYPE; total numeric(18,8); v_sku text; v_label text;
BEGIN
 IF length(trim(coalesce(p_order_id,''))) NOT BETWEEN 1 AND 160 OR length(trim(coalesce(p_offer_id,''))) NOT BETWEEN 1 AND 160 OR length(trim(coalesce(p_buyer_id,''))) NOT BETWEEN 1 AND 160 OR length(trim(coalesce(p_key,''))) NOT BETWEEN 8 AND 128 OR p_quantity IS NULL OR p_quantity NOT BETWEEN 1 AND 99 THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF;
 PERFORM pg_advisory_xact_lock(hashtext(p_buyer_id),hashtext('market-order:'||p_key));
 PERFORM public.gh_marketplace_release_expired_reservations();
 SELECT * INTO old FROM public.gh_marketplace_orders WHERE buyer_id=p_buyer_id AND client_request_id=p_key;
 IF FOUND THEN IF old.negotiated_offer_id=p_offer_id AND old.quantity=p_quantity THEN RETURN jsonb_build_object('ok',true,'idempotent',true,'order',jsonb_build_object('id',old.id,'listingId',old.listing_id,'listingTitle',old.listing_title,'buyerId',old.buyer_id,'sellerId',old.seller_id,'quantity',old.quantity,'unitPrice',old.unit_price,'currency',old.currency,'totalAmount',old.total_amount,'status',old.status,'paymentMethod',old.payment_method,'paymentStatus',old.payment_status,'paymentIntentId',old.payment_intent_id,'paymentId',old.payment_id,'txid',old.txid,'ghcSpendRef',old.ghc_spend_ref,'audit',old.audit,'createdAt',extract(epoch from old.created_at)*1000,'updatedAt',extract(epoch from old.updated_at)*1000,'reservationExpiresAt',CASE WHEN old.reservation_expires_at IS NULL THEN NULL ELSE extract(epoch from old.reservation_expires_at)*1000 END,'variantId',old.variant_id,'variantSku',old.variant_sku,'variantLabel',old.variant_label,'negotiatedOfferId',old.negotiated_offer_id)); END IF; RETURN jsonb_build_object('ok',false,'error','IDEMPOTENCY_CONFLICT'); END IF;
 SELECT * INTO o FROM public.gh_marketplace_offers WHERE id=p_offer_id FOR UPDATE;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','OFFER_NOT_FOUND'); END IF;
 IF o.buyer_id<>p_buyer_id THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
 IF o.status<>'accepted' OR o.expires_at<=now() OR o.converted_order_id IS NOT NULL THEN RETURN jsonb_build_object('ok',false,'error','OFFER_NOT_CHECKOUT_READY'); END IF;
 SELECT * INTO l FROM public.gh_marketplace_listings WHERE id=o.listing_id FOR UPDATE;
 IF NOT FOUND OR l.status<>'active' THEN RETURN jsonb_build_object('ok',false,'error','LISTING_UNAVAILABLE'); END IF;
 IF l.seller_id<>o.seller_id OR upper(l.currency)<>o.currency THEN RETURN jsonb_build_object('ok',false,'error','LISTING_CHANGED'); END IF;
 IF o.variant_id IS NOT NULL THEN
  SELECT * INTO v FROM public.gh_marketplace_variants WHERE id=o.variant_id AND listing_id=l.id FOR UPDATE;
  IF NOT FOUND OR NOT v.active OR v.seller_id<>o.seller_id OR upper(v.currency)<>o.currency OR v.price<>o.listing_price THEN RETURN jsonb_build_object('ok',false,'error','VARIANT_UNAVAILABLE'); END IF;
  IF v.stock_on_hand-v.stock_reserved<p_quantity THEN RETURN jsonb_build_object('ok',false,'error','INSUFFICIENT_STOCK','available',greatest(0,v.stock_on_hand-v.stock_reserved)); END IF;
  v_sku:=v.sku; v_label:=v.label; total:=round(o.offered_price*p_quantity,8);
  UPDATE public.gh_marketplace_variants SET stock_reserved=stock_reserved+p_quantity,updated_at=now() WHERE id=v.id;
  UPDATE public.gh_marketplace_listings SET availability=(SELECT coalesce(sum(stock_on_hand-stock_reserved),0)::integer FROM public.gh_marketplace_variants WHERE listing_id=l.id AND active=true),status=CASE WHEN status IN ('active','sold_out') THEN CASE WHEN (SELECT coalesce(sum(stock_on_hand-stock_reserved),0) FROM public.gh_marketplace_variants WHERE listing_id=l.id AND active=true)<=0 THEN 'sold_out' ELSE 'active' END ELSE status END,updated_at=now() WHERE id=l.id;
 ELSE
  IF EXISTS(SELECT 1 FROM public.gh_marketplace_variants WHERE listing_id=l.id AND active=true) THEN RETURN jsonb_build_object('ok',false,'error','VARIANT_SELECTION_REQUIRED'); END IF;
  IF l.price<>o.listing_price THEN RETURN jsonb_build_object('ok',false,'error','LISTING_CHANGED'); END IF;
  IF l.availability<p_quantity THEN RETURN jsonb_build_object('ok',false,'error','INSUFFICIENT_STOCK','available',l.availability); END IF;
  total:=round(o.offered_price*p_quantity,8);
  UPDATE public.gh_marketplace_listings SET availability=availability-p_quantity,status=CASE WHEN availability-p_quantity=0 THEN 'sold_out' ELSE status END,updated_at=now() WHERE id=l.id;
 END IF;
 INSERT INTO public.gh_marketplace_orders(id,listing_id,listing_title,buyer_id,seller_id,quantity,unit_price,currency,total_amount,status,payment_method,payment_status,audit,created_at,updated_at,client_request_id,stock_reserved,reservation_expires_at,negotiated_offer_id,variant_id,variant_sku,variant_label)
 VALUES(p_order_id,l.id,left(l.title,200),p_buyer_id,l.seller_id,p_quantity,o.offered_price,o.currency,total,'payment_pending','none','pending',jsonb_build_array(jsonb_build_object('at',(extract(epoch from now())*1000)::bigint,'action','ACCEPTED_OFFER_CHECKOUT','detail',o.id)),now(),now(),p_key,p_quantity,now()+interval '15 minutes',o.id,o.variant_id,v_sku,v_label) RETURNING * INTO r;
 UPDATE public.gh_marketplace_offers SET status='converted',converted_order_id=r.id,updated_at=now() WHERE id=o.id;
 RETURN jsonb_build_object('ok',true,'idempotent',false,'order',jsonb_build_object('id',r.id,'listingId',r.listing_id,'listingTitle',r.listing_title,'buyerId',r.buyer_id,'sellerId',r.seller_id,'quantity',r.quantity,'unitPrice',r.unit_price,'currency',r.currency,'totalAmount',r.total_amount,'status',r.status,'paymentMethod',r.payment_method,'paymentStatus',r.payment_status,'audit',r.audit,'createdAt',extract(epoch from r.created_at)*1000,'updatedAt',extract(epoch from r.updated_at)*1000,'reservationExpiresAt',extract(epoch from r.reservation_expires_at)*1000,'variantId',r.variant_id,'variantSku',r.variant_sku,'variantLabel',r.variant_label,'negotiatedOfferId',o.id));
EXCEPTION WHEN unique_violation THEN RETURN jsonb_build_object('ok',false,'error','IDEMPOTENCY_CONFLICT');
END; $$;

CREATE OR REPLACE FUNCTION public.gh_marketplace_storefront_get(p_seller_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE r public.gh_marketplace_storefronts%ROWTYPE; BEGIN SELECT * INTO r FROM public.gh_marketplace_storefronts WHERE seller_id=p_seller_id; IF NOT FOUND THEN RETURN jsonb_build_object('ok',true,'storefront',null); END IF; RETURN jsonb_build_object('ok',true,'storefront',jsonb_build_object('sellerId',r.seller_id,'displayName',r.display_name,'bio',r.bio,'logoUrl',r.logo_url,'bannerUrl',r.banner_url,'policies',r.policies,'updatedAt',r.updated_at)); END; $$;
CREATE OR REPLACE FUNCTION public.gh_marketplace_storefront_upsert(p_seller_id text,p_display_name text,p_bio text,p_logo_url text,p_banner_url text,p_policies jsonb,p_contact jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE r public.gh_marketplace_storefronts%ROWTYPE; BEGIN
 IF length(trim(coalesce(p_seller_id,''))) NOT BETWEEN 1 AND 160 OR length(trim(coalesce(p_display_name,''))) NOT BETWEEN 1 AND 100 OR length(coalesce(p_bio,''))>1200 OR jsonb_typeof(coalesce(p_policies,'{}'::jsonb))<>'object' OR jsonb_typeof(coalesce(p_contact,'{}'::jsonb))<>'object' OR octet_length(coalesce(p_policies,'{}'::jsonb)::text)>4000 OR octet_length(coalesce(p_contact,'{}'::jsonb)::text)>2000 THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF;
 IF (p_logo_url IS NOT NULL AND p_logo_url !~ '^https://') OR (p_banner_url IS NOT NULL AND p_banner_url !~ '^https://') THEN RETURN jsonb_build_object('ok',false,'error','INVALID_MEDIA_URL'); END IF;
 INSERT INTO public.gh_marketplace_storefronts(seller_id,display_name,bio,logo_url,banner_url,policies,contact_preferences) VALUES(p_seller_id,trim(p_display_name),trim(coalesce(p_bio,'')),p_logo_url,p_banner_url,coalesce(p_policies,'{}'::jsonb),coalesce(p_contact,'{}'::jsonb))
 ON CONFLICT(seller_id) DO UPDATE SET display_name=excluded.display_name,bio=excluded.bio,logo_url=excluded.logo_url,banner_url=excluded.banner_url,policies=excluded.policies,contact_preferences=CASE WHEN p_contact='{}'::jsonb THEN gh_marketplace_storefronts.contact_preferences ELSE excluded.contact_preferences END,updated_at=now() RETURNING * INTO r;
 RETURN jsonb_build_object('ok',true,'storefront',to_jsonb(r)); END; $$;

CREATE OR REPLACE FUNCTION public.gh_marketplace_return_create(p_id text,p_order_id text,p_buyer_id text,p_reason text,p_description text,p_key text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE o public.gh_marketplace_orders%ROWTYPE; c public.gh_marketplace_return_cases%ROWTYPE; BEGIN
 IF length(trim(coalesce(p_id,''))) NOT BETWEEN 1 AND 160 OR length(trim(coalesce(p_order_id,''))) NOT BETWEEN 1 AND 160 OR length(trim(coalesce(p_buyer_id,''))) NOT BETWEEN 1 AND 160 OR length(trim(coalesce(p_key,''))) NOT BETWEEN 8 AND 128 OR p_reason NOT IN ('not_as_described','damaged','not_received','wrong_item','service_issue','other') OR length(trim(coalesce(p_description,''))) NOT BETWEEN 10 AND 2000 THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF;
 PERFORM pg_advisory_xact_lock(hashtext(p_buyer_id),hashtext('market-return:'||p_order_id));
 SELECT * INTO c FROM public.gh_marketplace_return_cases WHERE buyer_id=p_buyer_id AND idempotency_key=p_key; IF FOUND THEN IF c.order_id=p_order_id AND c.reason_code=p_reason AND c.buyer_description=trim(p_description) THEN RETURN jsonb_build_object('ok',true,'duplicate',true,'case',to_jsonb(c)); END IF; RETURN jsonb_build_object('ok',false,'error','IDEMPOTENCY_CONFLICT'); END IF;
 SELECT * INTO o FROM public.gh_marketplace_orders WHERE id=p_order_id FOR SHARE; IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','ORDER_NOT_FOUND'); END IF;
 IF o.buyer_id<>p_buyer_id THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF;
 IF o.payment_status<>'verified' OR o.status NOT IN ('confirmed','fulfilling','completed','disputed') THEN RETURN jsonb_build_object('ok',false,'error','ORDER_NOT_RETURNABLE'); END IF;
 IF p_reason<>'not_received' AND o.delivered_at IS NULL THEN RETURN jsonb_build_object('ok',false,'error','DELIVERY_NOT_CONFIRMED'); END IF;
 IF o.delivered_at IS NOT NULL AND o.delivered_at < now()-interval '14 days' THEN RETURN jsonb_build_object('ok',false,'error','RETURN_WINDOW_CLOSED'); END IF;
 INSERT INTO public.gh_marketplace_return_cases(id,order_id,buyer_id,seller_id,reason_code,buyer_description,status,idempotency_key) VALUES(p_id,o.id,p_buyer_id,o.seller_id,p_reason,trim(p_description),'requested',p_key) RETURNING * INTO c;
 RETURN jsonb_build_object('ok',true,'duplicate',false,'case',to_jsonb(c)); EXCEPTION WHEN unique_violation THEN RETURN jsonb_build_object('ok',false,'error','RETURN_ALREADY_EXISTS'); END; $$;
-- Approval does not itself issue a refund; existing verified refund authority remains separate.
CREATE OR REPLACE FUNCTION public.gh_marketplace_return_respond(p_case_id text,p_seller_id text,p_action text,p_response text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE c public.gh_marketplace_return_cases%ROWTYPE; a text:=lower(trim(coalesce(p_action,''))); BEGIN
 SELECT * INTO c FROM public.gh_marketplace_return_cases WHERE id=p_case_id FOR UPDATE; IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','CASE_NOT_FOUND'); END IF; IF length(trim(coalesce(p_seller_id,''))) NOT BETWEEN 1 AND 160 OR length(trim(coalesce(p_response,''))) NOT BETWEEN 3 AND 1000 OR p_response ~ '[[:cntrl:]]' THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF; IF c.seller_id<>p_seller_id THEN RETURN jsonb_build_object('ok',false,'error','FORBIDDEN'); END IF; IF ((a='approve' AND c.status='approved') OR (a='reject' AND c.status='rejected')) AND c.seller_response=left(trim(coalesce(p_response,'')),1000) THEN RETURN jsonb_build_object('ok',true,'duplicate',true,'case',to_jsonb(c)); END IF; IF c.status<>'requested' OR a NOT IN ('approve','reject') THEN RETURN jsonb_build_object('ok',false,'error','INVALID_STATE'); END IF;
 UPDATE public.gh_marketplace_return_cases SET status=CASE WHEN a='approve' THEN 'approved' ELSE 'rejected' END,seller_response=left(trim(coalesce(p_response,'')),1000),updated_at=now(),resolved_at=CASE WHEN a='reject' THEN now() ELSE NULL END WHERE id=c.id RETURNING * INTO c;
 RETURN jsonb_build_object('ok',true,'case',to_jsonb(c)); END; $$;

-- Checkout group is a recovery envelope only: it never combines currencies or
-- authorizes a cross-seller aggregate payment. Each order keeps its own payment flow.
CREATE OR REPLACE FUNCTION public.gh_marketplace_checkout_group_upsert(p_id text,p_buyer_id text,p_key text,p_currency text,p_order_ids jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE g public.gh_marketplace_checkout_groups%ROWTYPE; n integer; bad integer; BEGIN
 IF length(trim(coalesce(p_id,''))) NOT BETWEEN 1 AND 160 OR length(trim(coalesce(p_buyer_id,''))) NOT BETWEEN 1 AND 160 OR length(trim(coalesce(p_key,''))) NOT BETWEEN 8 AND 128 OR upper(p_currency) NOT IN ('GHC','PI') OR jsonb_typeof(p_order_ids) IS DISTINCT FROM 'array' THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF;
 IF jsonb_array_length(p_order_ids) NOT BETWEEN 1 AND 20 THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF;
 SELECT count(*),count(*) FILTER(WHERE buyer_id<>p_buyer_id OR currency<>upper(p_currency) OR status NOT IN ('payment_pending','payment_verified','confirmed','fulfilling','completed')) INTO n,bad FROM public.gh_marketplace_orders WHERE id IN (SELECT jsonb_array_elements_text(p_order_ids));
 IF n<>jsonb_array_length(p_order_ids) OR bad>0 THEN RETURN jsonb_build_object('ok',false,'error','ORDER_GROUP_MISMATCH'); END IF;
 INSERT INTO public.gh_marketplace_checkout_groups(id,buyer_id,idempotency_key,currency,status,order_ids) VALUES(p_id,p_buyer_id,p_key,upper(p_currency),'ready',p_order_ids)
 ON CONFLICT(buyer_id,idempotency_key) DO UPDATE SET updated_at=now() WHERE gh_marketplace_checkout_groups.order_ids=excluded.order_ids AND gh_marketplace_checkout_groups.currency=excluded.currency RETURNING * INTO g;
 IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','IDEMPOTENCY_CONFLICT'); END IF; RETURN jsonb_build_object('ok',true,'group',to_jsonb(g)); END; $$;

CREATE OR REPLACE FUNCTION public.gh_marketplace_checkout_groups_for_user(p_buyer_id text,p_limit integer DEFAULT 20)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE rows jsonb; BEGIN
 IF length(trim(coalesce(p_buyer_id,''))) NOT BETWEEN 1 AND 160 THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF;
 SELECT COALESCE(jsonb_agg(to_jsonb(q) ORDER BY q.created_at DESC),'[]'::jsonb) INTO rows FROM (SELECT id,buyer_id,idempotency_key,currency,status,order_ids,created_at,updated_at FROM public.gh_marketplace_checkout_groups WHERE buyer_id=p_buyer_id ORDER BY created_at DESC LIMIT LEAST(30,GREATEST(1,COALESCE(p_limit,20)))) q;
 RETURN jsonb_build_object('ok',true,'groups',rows);
END; $$;

-- Keep privileged RPC revocations explicit and auditable in migration source.
REVOKE ALL ON FUNCTION public.gh_marketplace_offer_create(text,text,text,text,numeric,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_offer_respond(text,text,text,numeric,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_order_create_from_offer(text,text,text,text,integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_storefront_get(text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_storefront_upsert(text,text,text,text,text,jsonb,jsonb) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_return_create(text,text,text,text,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_return_respond(text,text,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_checkout_group_upsert(text,text,text,text,jsonb) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_checkout_groups_for_user(text,integer) FROM PUBLIC,anon,authenticated;
DO $$ DECLARE f text; BEGIN
 FOREACH f IN ARRAY ARRAY['gh_marketplace_offer_create(text,text,text,text,numeric,text,text)','gh_marketplace_offer_respond(text,text,text,numeric,text)','gh_marketplace_order_create_from_offer(text,text,text,text,integer)','gh_marketplace_storefront_get(text)','gh_marketplace_storefront_upsert(text,text,text,text,text,jsonb,jsonb)','gh_marketplace_return_create(text,text,text,text,text,text)','gh_marketplace_return_respond(text,text,text,text)','gh_marketplace_checkout_group_upsert(text,text,text,text,jsonb)','gh_marketplace_checkout_groups_for_user(text,integer)'] LOOP EXECUTE 'REVOKE ALL ON FUNCTION public.'||f||' FROM PUBLIC,anon,authenticated'; EXECUTE 'GRANT EXECUTE ON FUNCTION public.'||f||' TO service_role'; END LOOP; END $$;
COMMENT ON TABLE public.gh_marketplace_offers IS 'Negotiated buyer offers with locked accepted price snapshots and atomic inventory-reserved checkout conversion.';
COMMENT ON TABLE public.gh_marketplace_return_cases IS 'Buyer protection and return requests; approval does not itself issue a refund.';
COMMENT ON TABLE public.gh_marketplace_checkout_groups IS 'Recovery envelope for multiple same-buyer, same-currency orders; not an aggregate payment authorization.';

CREATE OR REPLACE FUNCTION public.gh_marketplace_offers_for_user(p_user_id text,p_role text,p_limit integer DEFAULT 30)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE rows jsonb; BEGIN
 IF p_role NOT IN ('buyer','seller') OR length(trim(coalesce(p_user_id,''))) NOT BETWEEN 1 AND 160 THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF;
 UPDATE public.gh_marketplace_offers SET status='expired',updated_at=now() WHERE expires_at<=now() AND status IN ('pending','countered','accepted') AND CASE WHEN p_role='buyer' THEN buyer_id=p_user_id ELSE seller_id=p_user_id END;
 SELECT COALESCE(jsonb_agg(to_jsonb(q) ORDER BY q.created_at DESC),'[]'::jsonb) INTO rows FROM (SELECT o.id,o.listing_id,l.title AS listing_title,o.variant_id,v.label AS variant_label,o.buyer_id,o.seller_id,o.currency,o.listing_price,o.offered_price,o.counter_price,o.status,o.buyer_message,o.seller_message,o.expires_at,o.accepted_at,o.converted_order_id,o.created_at,o.updated_at FROM public.gh_marketplace_offers o JOIN public.gh_marketplace_listings l ON l.id=o.listing_id LEFT JOIN public.gh_marketplace_variants v ON v.id=o.variant_id WHERE CASE WHEN p_role='buyer' THEN o.buyer_id=p_user_id ELSE o.seller_id=p_user_id END ORDER BY o.created_at DESC LIMIT LEAST(50,GREATEST(1,COALESCE(p_limit,30)))) q;
 RETURN jsonb_build_object('ok',true,'offers',rows);
END; $$;
CREATE OR REPLACE FUNCTION public.gh_marketplace_returns_for_user(p_user_id text,p_role text,p_limit integer DEFAULT 30)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE rows jsonb; BEGIN
 IF p_role NOT IN ('buyer','seller') OR length(trim(coalesce(p_user_id,''))) NOT BETWEEN 1 AND 160 THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF;
 SELECT COALESCE(jsonb_agg(to_jsonb(q) ORDER BY q.requested_at DESC),'[]'::jsonb) INTO rows FROM (SELECT id,order_id,buyer_id,seller_id,reason_code,buyer_description,status,seller_response,resolution_note,requested_at,updated_at,resolved_at FROM public.gh_marketplace_return_cases WHERE CASE WHEN p_role='buyer' THEN buyer_id=p_user_id ELSE seller_id=p_user_id END ORDER BY requested_at DESC LIMIT LEAST(50,GREATEST(1,COALESCE(p_limit,30)))) q;
 RETURN jsonb_build_object('ok',true,'cases',rows);
END; $$;
CREATE OR REPLACE FUNCTION public.gh_marketplace_financial_reconciliation_for_user(p_user_id text,p_limit integer DEFAULT 50)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE rows jsonb; BEGIN
 IF length(trim(coalesce(p_user_id,''))) NOT BETWEEN 1 AND 160 THEN RETURN jsonb_build_object('ok',false,'error','INVALID_INPUT'); END IF;
 SELECT COALESCE(jsonb_agg(jsonb_build_object(
  'id',q.id,'listingId',q.listing_id,'listingTitle',q.listing_title,'buyerId',q.buyer_id,'sellerId',q.seller_id,'canGroup',q.buyer_id=p_user_id AND q.status IN ('payment_pending','payment_verified','confirmed','fulfilling','completed'),
  'quantity',q.quantity,'unitPrice',q.unit_price,'currency',q.currency,'totalAmount',q.total_amount,
  'status',q.status,'paymentMethod',q.payment_method,'paymentStatus',q.payment_status,
  'paymentIntentId',q.payment_intent_id,'paymentId',q.payment_id,'txid',q.txid,'ghcSpendRef',q.ghc_spend_ref,
  'negotiatedOfferId',q.negotiated_offer_id,'createdAt',q.created_at,'updatedAt',q.updated_at,'completedAt',q.completed_at,
  'ledgerTransaction',q.ledger_transaction,'piPaymentIntent',q.pi_payment_intent,'proceedsSnapshot',q.proceeds_snapshot,
  'reconciliationStatus',CASE WHEN q.payment_status<>'verified' THEN 'not_settled'
    WHEN q.proceeds_snapshot IS NULL THEN 'missing_proceeds_snapshot'
    WHEN q.currency='GHC' AND q.ledger_transaction IS NULL THEN 'missing_ghc_ledger_entry'
    WHEN q.currency='GHC' AND (q.ledger_transaction->>'status'<>'posted' OR round((q.ledger_transaction->>'amount')::numeric,4)<>round(q.total_amount,4) OR q.ledger_transaction->>'user_id'<>q.buyer_id) THEN 'ghc_ledger_mismatch'
    WHEN q.currency='PI' AND q.pi_payment_intent IS NULL THEN 'missing_pi_payment_intent'
    WHEN q.currency='PI' AND ((q.pi_payment_intent->>'status') NOT IN ('COMPLETED','FULFILLED') OR abs((q.pi_payment_intent->>'amount')::numeric-q.total_amount)>0.001 OR q.pi_payment_intent->>'user_id'<>q.buyer_id) THEN 'pi_payment_mismatch'
    WHEN round((q.proceeds_snapshot->>'gross_amount')::numeric,8)<>round(q.total_amount,8) OR q.proceeds_snapshot->>'currency'<>q.currency OR (q.currency='GHC' AND q.proceeds_snapshot->>'ghc_spend_ref'<>'market_order_'||q.id) OR (q.currency='PI' AND q.proceeds_snapshot->>'payment_intent_id' IS DISTINCT FROM q.payment_intent_id) THEN 'proceeds_snapshot_mismatch'
    ELSE 'matched' END,
  'sellerNet',CASE WHEN q.proceeds_snapshot IS NULL THEN NULL ELSE q.proceeds_snapshot->>'seller_net' END,
  'platformCommission',CASE WHEN q.proceeds_snapshot IS NULL THEN NULL ELSE q.proceeds_snapshot->>'platform_commission' END,
  'commissionBps',CASE WHEN q.proceeds_snapshot IS NULL THEN NULL ELSE q.proceeds_snapshot->>'commission_bps' END
 ) ORDER BY q.created_at DESC),'[]'::jsonb) INTO rows
 FROM (SELECT o.id,o.listing_id,o.listing_title,o.buyer_id,o.seller_id,o.quantity,o.unit_price,o.currency,o.total_amount,o.status,o.payment_method,o.payment_status,o.payment_intent_id,o.payment_id,o.txid,o.ghc_spend_ref,o.negotiated_offer_id,o.created_at,o.updated_at,o.completed_at,
  CASE WHEN upper(o.currency)='GHC' THEN (SELECT jsonb_build_object('id',t.id,'user_id',t.user_id,'kind',t.kind,'amount',t.amount,'status',t.status,'reason',t.reason,'source_event',t.source_event,'reference_id',t.reference_id,'created_at',t.created_at,'posted_at',t.posted_at) FROM public.ghc_transactions t WHERE t.user_id=o.buyer_id AND t.reference_id='market_order_'||o.id AND t.kind='spent' ORDER BY t.created_at DESC LIMIT 1) ELSE NULL END AS ledger_transaction,
  CASE WHEN upper(o.currency)='PI' THEN (SELECT jsonb_build_object('id',i.id,'user_id',i.user_id,'purpose',i.purpose,'amount',i.amount,'currency',i.currency,'status',i.status,'reference_id',i.reference_id,'txid',i.txid,'completed_at',i.completed_at) FROM public.ghc_payment_intents i WHERE i.id=o.payment_intent_id AND i.user_id=o.buyer_id AND i.purpose='marketplace' AND i.reference_id IN (o.id,'market_order_'||o.id) LIMIT 1) ELSE NULL END AS pi_payment_intent,
  (SELECT jsonb_build_object('order_id',p.order_id,'seller_id',p.seller_id,'buyer_id',p.buyer_id,'currency',p.currency,'gross_amount',p.gross_amount,'commission_bps',p.commission_bps,'platform_commission',p.platform_commission,'seller_net',p.seller_net,'payment_method',p.payment_method,'payment_intent_id',p.payment_intent_id,'ghc_spend_ref',p.ghc_spend_ref,'created_at',p.created_at) FROM public.gh_marketplace_order_proceeds p WHERE p.order_id=o.id LIMIT 1) AS proceeds_snapshot
 FROM public.gh_marketplace_orders o WHERE o.buyer_id=p_user_id OR o.seller_id=p_user_id ORDER BY o.created_at DESC LIMIT LEAST(100,GREATEST(1,COALESCE(p_limit,50)))) q;
 RETURN jsonb_build_object('ok',true,'orders',rows,'source','marketplace_orders_plus_ghc_transactions_plus_pi_payment_intents_plus_immutable_proceeds','readOnly',true);
END; $$;
-- Explicit revocations for read-only account-scoped RPCs.
REVOKE ALL ON FUNCTION public.gh_marketplace_offers_for_user(text,text,integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_returns_for_user(text,text,integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.gh_marketplace_financial_reconciliation_for_user(text,integer) FROM PUBLIC,anon,authenticated;
DO $$ DECLARE f text; BEGIN FOREACH f IN ARRAY ARRAY['gh_marketplace_offers_for_user(text,text,integer)','gh_marketplace_returns_for_user(text,text,integer)','gh_marketplace_financial_reconciliation_for_user(text,integer)'] LOOP EXECUTE 'REVOKE ALL ON FUNCTION public.'||f||' FROM PUBLIC,anon,authenticated'; EXECUTE 'GRANT EXECUTE ON FUNCTION public.'||f||' TO service_role'; END LOOP; END $$;
