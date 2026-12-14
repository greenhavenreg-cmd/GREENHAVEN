-- RUN684 Mainnet-only atomic Pi marketplace reservation guard.
-- This migration is intended ONLY for the dedicated GreenHaven Mainnet database.
-- Testnet retains the dual-currency reservation functions and its own migration history.
-- No existing orders or balances are rewritten.
CREATE OR REPLACE FUNCTION public.gh_marketplace_order_create_pi_reserved(
  p_row jsonb,
  p_idempotency_key text,
  p_variant_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_listing_id text := trim(COALESCE(p_row->>'listingId', ''));
  v_buyer text := trim(COALESCE(p_row->>'buyerId', ''));
  v_key text := trim(COALESCE(p_idempotency_key, ''));
  v_existing public.gh_marketplace_orders%ROWTYPE;
  v_listing public.gh_marketplace_listings%ROWTYPE;
BEGIN
  IF v_listing_id = '' OR v_buyer = '' OR length(v_key) < 8 OR length(v_key) > 128
     OR v_key !~ '^[A-Za-z0-9._:-]+$' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_INPUT');
  END IF;

  -- Replays are also checked against the immutable stored currency. A legacy GHC
  -- order is never converted into a Pi order by replaying an idempotency key.
  SELECT * INTO v_existing
    FROM public.gh_marketplace_orders
   WHERE buyer_id = v_buyer AND client_request_id = v_key;
  IF FOUND THEN
    IF upper(COALESCE(v_existing.currency, '')) <> 'PI' THEN
      RETURN jsonb_build_object('ok', false, 'error', 'PI_CURRENCY_REQUIRED_ON_MAINNET');
    END IF;
    IF p_variant_id IS NOT NULL AND trim(p_variant_id) <> '' THEN
      IF to_regprocedure('public.gh_marketplace_order_create_variant_reserved(jsonb,text,text)') IS NULL THEN
        RETURN jsonb_build_object('ok', false, 'error', 'VARIANT_CHECKOUT_NOT_READY');
      END IF;
      RETURN public.gh_marketplace_order_create_variant_reserved(p_row, p_idempotency_key, p_variant_id);
    END IF;
    RETURN public.gh_marketplace_order_create_reserved(p_row, p_idempotency_key);
  END IF;

  -- Hold the listing row lock through the delegated reservation RPC. This closes
  -- the route-preflight race: price/currency/status/stock cannot change between
  -- the Pi check and the underlying inventory reservation in this transaction.
  SELECT * INTO v_listing
    FROM public.gh_marketplace_listings
   WHERE id = v_listing_id
   FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'LISTING_NOT_FOUND');
  END IF;
  IF upper(COALESCE(v_listing.currency, '')) <> 'PI' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'PI_CURRENCY_REQUIRED_ON_MAINNET');
  END IF;

  IF p_variant_id IS NOT NULL AND trim(p_variant_id) <> '' THEN
    IF to_regprocedure('public.gh_marketplace_order_create_variant_reserved(jsonb,text,text)') IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'error', 'VARIANT_CHECKOUT_NOT_READY');
    END IF;
    RETURN public.gh_marketplace_order_create_variant_reserved(p_row, p_idempotency_key, p_variant_id);
  END IF;
  RETURN public.gh_marketplace_order_create_reserved(p_row, p_idempotency_key);
END;
$$;

REVOKE ALL ON FUNCTION public.gh_marketplace_order_create_pi_reserved(jsonb, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gh_marketplace_order_create_pi_reserved(jsonb, text, text)
  TO service_role;
