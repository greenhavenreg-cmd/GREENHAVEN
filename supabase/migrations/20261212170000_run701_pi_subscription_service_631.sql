-- RUN701: move GreenHaven Premium's accepted Pi subscription service to the
-- newly registered Testnet service 631. Service 630 remains historical/fallback.
-- Additive only: existing Free/VIP/VVIP membership is untouched.
alter table public.premium_service_subscriptions
  add column if not exists wallet_address text;

create index if not exists premium_service_subscriptions_wallet_service_idx
  on public.premium_service_subscriptions (wallet_address, provider_service_id, created_at desc)
  where wallet_address is not null;

comment on column public.premium_service_subscriptions.wallet_address is
  'Pi Testnet subscriber wallet proven by the successful signed subscribe transaction; server-only.';
