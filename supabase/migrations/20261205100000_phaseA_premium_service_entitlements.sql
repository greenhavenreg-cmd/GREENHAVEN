-- Phase A: Premium service subscription ledger. This is separate from the
-- existing FREE/VIP/VVIP membership table and cannot alter membership status.
create table if not exists public.premium_service_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  service_key text not null default 'greenhaven_premium' check (service_key = 'greenhaven_premium'),
  provider text not null check (provider in ('pi_subscription_v1', 'admin_comp')),
  provider_service_id text,
  provider_subscription_id text,
  provider_payment_id text,
  status text not null check (status in ('pending', 'trialing', 'active', 'past_due', 'canceled', 'cancelled', 'expired', 'revoked')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  trial_end timestamptz,
  entitlement_keys text[] not null default array[
    'marketplace_pro_dashboard', 'marketplace_bulk_tools',
    'marketplace_inventory_intelligence', 'curation_studio',
    'curation_collections', 'curation_analytics'
  ]::text[],
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint premium_subscription_provider_reference check (
    provider <> 'pi_subscription_v1' or (provider_service_id is not null and (provider_subscription_id is not null or provider_payment_id is not null))
  )
);
create index if not exists premium_service_subscriptions_user_service_idx
  on public.premium_service_subscriptions (user_id, service_key, created_at desc);
create unique index if not exists premium_service_subscriptions_provider_subscription_uidx
  on public.premium_service_subscriptions (provider, provider_subscription_id)
  where provider_subscription_id is not null;
create unique index if not exists premium_service_subscriptions_provider_payment_uidx
  on public.premium_service_subscriptions (provider, provider_payment_id)
  where provider_payment_id is not null;
alter table public.premium_service_subscriptions enable row level security;
revoke all on public.premium_service_subscriptions from anon, authenticated;
grant select, insert, update on public.premium_service_subscriptions to service_role;
comment on table public.premium_service_subscriptions is
  'Server-verified additive GreenHaven Premium service access. Never represents or modifies FREE/VIP/VVIP membership.';

-- Private, owner-scoped Curation Studio collections. API routes additionally
-- verify the authenticated owner before every operation; client roles cannot
-- query or mutate these tables directly.
create table if not exists public.premium_curation_collections (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  title text not null check (char_length(title) between 2 and 80),
  description text check (description is null or char_length(description) <= 240),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists premium_curation_collections_owner_updated_idx
  on public.premium_curation_collections (user_id, updated_at desc);
create table if not exists public.premium_curation_collection_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.premium_curation_collections(id) on delete cascade,
  post_id text not null references public.gh_posts(id) on delete cascade check (post_id ~ '^[A-Za-z0-9_-]{1,128}$'),
  note text check (note is null or char_length(note) <= 240),
  created_at timestamptz not null default now(),
  unique (collection_id, post_id)
);
create index if not exists premium_curation_collection_items_collection_idx
  on public.premium_curation_collection_items (collection_id, created_at desc);
alter table public.premium_curation_collections enable row level security;
alter table public.premium_curation_collection_items enable row level security;
revoke all on public.premium_curation_collections, public.premium_curation_collection_items from anon, authenticated;
grant select, insert, update, delete on public.premium_curation_collections, public.premium_curation_collection_items to service_role;
