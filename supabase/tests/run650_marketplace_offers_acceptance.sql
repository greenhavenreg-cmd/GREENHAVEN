-- RUN650 disposable-database acceptance contract.
-- Apply all prerequisite canonical migrations and RUN650 in a disposable Supabase DB first.
-- This script is read-only and does not create test users, orders, offers or payments.
DO $$
DECLARE
  t text;
  f text;
  fn regprocedure;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'gh_marketplace_offers',
    'gh_marketplace_storefronts',
    'gh_marketplace_return_cases',
    'gh_marketplace_checkout_groups'
  ] LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      RAISE EXCEPTION 'RUN650_TABLE_MISSING: %', t;
    END IF;
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid=to_regclass('public.' || t)) THEN
      RAISE EXCEPTION 'RUN650_RLS_DISABLED: %', t;
    END IF;
    IF has_table_privilege('anon',to_regclass('public.' || t),'SELECT')
       OR has_table_privilege('authenticated',to_regclass('public.' || t),'SELECT') THEN
      RAISE EXCEPTION 'RUN650_CLIENT_TABLE_ACCESS: %', t;
    END IF;
  END LOOP;

  FOREACH f IN ARRAY ARRAY[
    'gh_marketplace_offer_create(text,text,text,text,numeric,text,text)',
    'gh_marketplace_offer_respond(text,text,text,numeric,text)',
    'gh_marketplace_order_create_from_offer(text,text,text,text,integer)',
    'gh_marketplace_storefront_get(text)',
    'gh_marketplace_storefront_upsert(text,text,text,text,text,jsonb,jsonb)',
    'gh_marketplace_return_create(text,text,text,text,text,text)',
    'gh_marketplace_return_respond(text,text,text,text)',
    'gh_marketplace_checkout_group_upsert(text,text,text,text,jsonb)',
    'gh_marketplace_checkout_groups_for_user(text,integer)',
    'gh_marketplace_offers_for_user(text,text,integer)',
    'gh_marketplace_returns_for_user(text,text,integer)',
    'gh_marketplace_financial_reconciliation_for_user(text,integer)'
  ] LOOP
    fn := to_regprocedure('public.' || f);
    IF fn IS NULL THEN RAISE EXCEPTION 'RUN650_RPC_MISSING: %', f; END IF;
    IF NOT has_function_privilege('service_role',fn,'EXECUTE') THEN
      RAISE EXCEPTION 'RUN650_SERVICE_ROLE_CANNOT_EXECUTE: %', f;
    END IF;
    IF has_function_privilege('anon',fn,'EXECUTE') OR has_function_privilege('authenticated',fn,'EXECUTE') THEN
      RAISE EXCEPTION 'RUN650_CLIENT_RPC_EXECUTE: %', f;
    END IF;
    IF NOT (SELECT prosecdef FROM pg_proc WHERE oid=fn) THEN
      RAISE EXCEPTION 'RUN650_RPC_NOT_SECURITY_DEFINER: %', f;
    END IF;
  END LOOP;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid='public.gh_marketplace_offers'::regclass
      AND contype='f' AND conname ILIKE '%variant%'
  ) THEN RAISE EXCEPTION 'RUN650_OFFER_VARIANT_FK_MISSING'; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname='public'
      AND tablename='gh_marketplace_offers' AND indexdef ILIKE '%buyer_id%idempotency_key%'
  ) THEN RAISE EXCEPTION 'RUN650_OFFER_IDEMPOTENCY_INDEX_MISSING'; END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='gh_marketplace_orders_negotiated_offer_fk') THEN
    RAISE EXCEPTION 'RUN650_ORDER_OFFER_FOREIGN_KEY_MISSING';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname='public'
      AND tablename='gh_marketplace_return_cases' AND indexdef ILIKE '%order_id%'
  ) THEN RAISE EXCEPTION 'RUN650_RETURN_ORDER_UNIQUENESS_MISSING'; END IF;

  IF position('o.offered_price' IN pg_get_functiondef(to_regprocedure('public.gh_marketplace_order_create_from_offer(text,text,text,text,integer)'))) = 0
     OR position('FOR UPDATE' IN pg_get_functiondef(to_regprocedure('public.gh_marketplace_order_create_from_offer(text,text,text,text,integer)'))) = 0 THEN
    RAISE EXCEPTION 'RUN650_ACCEPTED_OFFER_LOCK_OR_PRICE_SOURCE_MISSING';
  END IF;

  IF position('gh_marketplace_order_proceeds' IN pg_get_functiondef(to_regprocedure('public.gh_marketplace_financial_reconciliation_for_user(text,integer)'))) = 0
     OR position('ghc_transactions' IN pg_get_functiondef(to_regprocedure('public.gh_marketplace_financial_reconciliation_for_user(text,integer)'))) = 0
     OR position('ghc_payment_intents' IN pg_get_functiondef(to_regprocedure('public.gh_marketplace_financial_reconciliation_for_user(text,integer)'))) = 0 THEN
    RAISE EXCEPTION 'RUN650_FINANCIAL_RECONCILIATION_SOURCES_MISSING';
  END IF;
END $$;

SELECT 'RUN650 marketplace offers/storefront/returns/checkout/reconciliation acceptance: PASS' AS result;
