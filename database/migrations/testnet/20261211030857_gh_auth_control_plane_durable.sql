-- Durable Mainnet authentication control plane.
-- Server-only RPCs: service_role may execute; anon/authenticated cannot.
create table if not exists public.gh_security_rate_limit_buckets (
  bucket_key text primary key check (length(btrim(bucket_key)) between 1 and 128),
  window_started_at timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0),
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);
create index if not exists gh_security_rate_limit_buckets_expires_idx
  on public.gh_security_rate_limit_buckets (expires_at);
alter table public.gh_security_rate_limit_buckets enable row level security;
revoke all on table public.gh_security_rate_limit_buckets from public, anon, authenticated;
grant all on table public.gh_security_rate_limit_buckets to service_role;

create table if not exists public.gh_security_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (length(btrim(event_type)) between 1 and 128),
  outcome text not null check (outcome in ('allowed', 'blocked', 'challenged', 'error')),
  reason_code text,
  actor_user_id text,
  target_user_id text,
  resource_type text,
  resource_id text,
  request_id text,
  correlation_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists gh_security_events_created_idx
  on public.gh_security_events (created_at desc);
create index if not exists gh_security_events_expires_idx
  on public.gh_security_events (expires_at);
alter table public.gh_security_events enable row level security;
revoke all on table public.gh_security_events from public, anon, authenticated;
grant all on table public.gh_security_events to service_role;

create or replace function public.gh_security_rate_limit_consume(
  p_bucket_key text, p_limit integer, p_window_ms integer
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare
  v_now timestamptz := clock_timestamp();
  v_window_started_at timestamptz;
  v_request_count integer;
  v_retry_after integer;
begin
  if p_bucket_key is null or length(btrim(p_bucket_key)) < 1 or length(p_bucket_key) > 128
     or p_limit is null or p_limit < 1 or p_limit > 100000
     or p_window_ms is null or p_window_ms < 1000 or p_window_ms > 86400000 then
    raise exception 'invalid durable rate limit arguments' using errcode = '22023';
  end if;
  insert into public.gh_security_rate_limit_buckets as bucket
    (bucket_key, window_started_at, request_count, expires_at, updated_at)
  values (p_bucket_key, v_now, 1, v_now + interval '2 days', v_now)
  on conflict (bucket_key) do update
    set window_started_at = case
          when bucket.window_started_at + make_interval(secs => p_window_ms::double precision / 1000.0) <= v_now then v_now
          else bucket.window_started_at end,
        request_count = case
          when bucket.window_started_at + make_interval(secs => p_window_ms::double precision / 1000.0) <= v_now then 1
          else bucket.request_count + 1 end,
        expires_at = v_now + interval '2 days',
        updated_at = v_now
  returning window_started_at, request_count into v_window_started_at, v_request_count;
  if v_request_count <= p_limit then
    return jsonb_build_object('ok', true, 'remaining', greatest(p_limit - v_request_count, 0));
  end if;
  v_retry_after := greatest(1, least(86400, ceil(extract(epoch from (
    v_window_started_at + make_interval(secs => p_window_ms::double precision / 1000.0) - v_now
  )))::integer));
  return jsonb_build_object('ok', false, 'retryAfterSec', v_retry_after);
end;
$function$;
revoke all on function public.gh_security_rate_limit_consume(text, integer, integer) from public, anon, authenticated;
grant execute on function public.gh_security_rate_limit_consume(text, integer, integer) to service_role;

create or replace function public.gh_security_event_append(
  p_event_type text, p_outcome text, p_reason_code text default null,
  p_actor_user_id text default null, p_target_user_id text default null,
  p_resource_type text default null, p_resource_id text default null,
  p_request_id text default null, p_correlation_id text default null,
  p_metadata jsonb default '{}'::jsonb,
  p_expires_at timestamptz default (now() + interval '90 days')
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $function$
declare v_id uuid;
begin
  insert into public.gh_security_events (
    event_type, outcome, reason_code, actor_user_id, target_user_id,
    resource_type, resource_id, request_id, correlation_id, metadata, expires_at
  ) values (
    p_event_type, p_outcome, p_reason_code, p_actor_user_id, p_target_user_id,
    p_resource_type, p_resource_id, p_request_id, p_correlation_id,
    coalesce(p_metadata, '{}'::jsonb),
    coalesce(p_expires_at, now() + interval '90 days')
  ) returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$function$;
revoke all on function public.gh_security_event_append(text, text, text, text, text, text, text, text, text, jsonb, timestamptz) from public, anon, authenticated;
grant execute on function public.gh_security_event_append(text, text, text, text, text, text, text, text, text, jsonb, timestamptz) to service_role;
