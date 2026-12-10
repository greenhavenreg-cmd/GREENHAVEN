-- Run only against a disposable database after applying RUN649 migration.
-- This validates schema/ACL/function contracts; it does not replace multi-account concurrency tests.
BEGIN;
DO $$
DECLARE
  v_definition text;
BEGIN
  IF to_regclass('public.gh_marketplace_reviews') IS NULL THEN
    RAISE EXCEPTION 'RUN649 review table missing';
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid='public.gh_marketplace_reviews'::regclass) THEN
    RAISE EXCEPTION 'RUN649 review table RLS is not enabled';
  END IF;
  IF has_table_privilege('anon','public.gh_marketplace_reviews','SELECT')
     OR has_table_privilege('authenticated','public.gh_marketplace_reviews','SELECT')
     OR has_table_privilege('authenticated','public.gh_marketplace_reviews','INSERT') THEN
    RAISE EXCEPTION 'RUN649 review table exposes direct client privileges';
  END IF;
  IF has_function_privilege('anon','public.gh_marketplace_review_create(text,text,text,text,integer,text)','EXECUTE')
     OR has_function_privilege('authenticated','public.gh_marketplace_review_create(text,text,text,text,integer,text)','EXECUTE')
     OR NOT has_function_privilege('service_role','public.gh_marketplace_review_create(text,text,text,text,integer,text)','EXECUTE') THEN
    RAISE EXCEPTION 'RUN649 review-create RPC ACL mismatch';
  END IF;
  IF has_function_privilege('anon','public.gh_marketplace_review_seller_response(text,text,text)','EXECUTE')
     OR has_function_privilege('authenticated','public.gh_marketplace_review_seller_response(text,text,text)','EXECUTE')
     OR NOT has_function_privilege('service_role','public.gh_marketplace_review_seller_response(text,text,text)','EXECUTE') THEN
    RAISE EXCEPTION 'RUN649 seller-response RPC ACL mismatch';
  END IF;
  IF has_function_privilege('anon','public.gh_marketplace_reviews_for_seller(text,integer)','EXECUTE')
     OR has_function_privilege('authenticated','public.gh_marketplace_reviews_for_seller(text,integer)','EXECUTE')
     OR NOT has_function_privilege('service_role','public.gh_marketplace_reviews_for_seller(text,integer)','EXECUTE') THEN
    RAISE EXCEPTION 'RUN649 seller-review read RPC ACL mismatch';
  END IF;
  SELECT pg_get_functiondef('public.gh_marketplace_review_create(text,text,text,text,integer,text)'::regprocedure) INTO v_definition;
  IF v_definition NOT ILIKE '%payment_status%verified%' OR v_definition NOT ILIKE '%status%completed%' OR v_definition NOT ILIKE '%buyer_id%' THEN
    RAISE EXCEPTION 'RUN649 review eligibility checks missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.gh_marketplace_reviews'::regclass AND conname='gh_marketplace_reviews_order_unique') THEN
    RAISE EXCEPTION 'RUN649 one-review-per-order constraint missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.gh_marketplace_reviews'::regclass AND conname='gh_marketplace_reviews_no_self') THEN
    RAISE EXCEPTION 'RUN649 self-review constraint missing';
  END IF;
END $$;
ROLLBACK;
