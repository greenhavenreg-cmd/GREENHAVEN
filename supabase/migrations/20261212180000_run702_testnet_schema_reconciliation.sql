-- RUN702: Testnet live-schema reconciliation checkpoint.
-- The preceding auth control-plane alignment is already reflected in Testnet
-- and contains live audit/rate-limit rows; do not drop/recreate those tables.
-- This migration asserts the required final shape and locks the release history.
do $guard$
begin
  if to_regclass('public.premium_service_subscriptions') is null then
    raise exception 'RUN702: premium_service_subscriptions is missing';
  end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='premium_service_subscriptions' and column_name='wallet_address') then
    raise exception 'RUN702: wallet_address column is missing';
  end if;
  if to_regclass('public.premium_service_subscriptions_wallet_service_idx') is null then
    raise exception 'RUN702: wallet/service lookup index is missing';
  end if;
  if not exists (select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='premium_service_subscriptions' and c.relrowsecurity) then
    raise exception 'RUN702: Premium subscription RLS is not enabled';
  end if;
  if to_regclass('public.gh_security_rate_limit_buckets') is null
     or to_regclass('public.gh_security_events') is null then
    raise exception 'RUN702: reconciled auth control-plane tables are missing';
  end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='gh_security_rate_limit_buckets' and column_name='window_ms')
     or not exists (select 1 from information_schema.columns where table_schema='public' and table_name='gh_security_rate_limit_buckets' and column_name='hit_count') then
    raise exception 'RUN702: auth rate-limit table is not in reconciled final shape';
  end if;
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='gh_security_events' and column_name='id' and data_type='bigint') then
    raise exception 'RUN702: auth event table is not in reconciled final shape';
  end if;
end;
$guard$;
