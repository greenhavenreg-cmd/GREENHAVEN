-- RUN738: restore the Mainnet Premium service subscription store.
-- This migration is Mainnet-only. It deliberately does not seed Testnet service
-- identifiers, subscription rows, or wallet bindings into the Mainnet database.
CREATE TABLE IF NOT EXISTS public.premium_service_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  service_key text NOT NULL DEFAULT 'greenhaven_premium',
  provider text NOT NULL,
  provider_service_id text,
  provider_subscription_id text,
  provider_payment_id text,
  status text NOT NULL,
  current_period_start timestamptz,
  current_period_end timestamptz,
  trial_end timestamptz,
  entitlement_keys text[] NOT NULL DEFAULT ARRAY[
    'marketplace_pro_dashboard',
    'marketplace_bulk_tools',
    'marketplace_inventory_intelligence',
    'curation_studio',
    'curation_collections',
    'curation_analytics',
    'creator_analytics',
    'creator_content_export',
    'research_report_export',
    'openmind_ai_assistant'
  ]::text[],
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  wallet_address text,
  CONSTRAINT premium_service_subscriptions_provider_check
    CHECK (provider = ANY (ARRAY['pi_subscription_v1'::text, 'admin_comp'::text])),
  CONSTRAINT premium_service_subscriptions_service_key_check
    CHECK (service_key = 'greenhaven_premium'::text),
  CONSTRAINT premium_service_subscriptions_status_check
    CHECK (status = ANY (ARRAY['pending'::text, 'trialing'::text, 'active'::text, 'past_due'::text, 'canceled'::text, 'cancelled'::text, 'expired'::text, 'revoked'::text])),
  CONSTRAINT premium_subscription_provider_reference
    CHECK (provider <> 'pi_subscription_v1' OR
      (provider_service_id IS NOT NULL AND
       (provider_subscription_id IS NOT NULL OR provider_payment_id IS NOT NULL)))
);

CREATE UNIQUE INDEX IF NOT EXISTS premium_service_subscriptions_provider_payment_uidx
  ON public.premium_service_subscriptions (provider, provider_payment_id)
  WHERE provider_payment_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS premium_service_subscriptions_provider_subscription_uidx
  ON public.premium_service_subscriptions (provider, provider_subscription_id)
  WHERE provider_subscription_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS premium_service_subscriptions_user_service_idx
  ON public.premium_service_subscriptions (user_id, service_key, created_at DESC);

CREATE INDEX IF NOT EXISTS premium_service_subscriptions_wallet_service_idx
  ON public.premium_service_subscriptions (wallet_address, provider_service_id, created_at DESC)
  WHERE wallet_address IS NOT NULL;

ALTER TABLE public.premium_service_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.premium_service_subscriptions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.premium_service_subscriptions TO service_role;

COMMENT ON TABLE public.premium_service_subscriptions IS
  'Server-managed verified GreenHaven Premium subscriptions. Client roles have no direct table access.';
COMMENT ON COLUMN public.premium_service_subscriptions.wallet_address IS
  'Mainnet subscriber wallet proven by the successful signed subscribe transaction; server-only.';
