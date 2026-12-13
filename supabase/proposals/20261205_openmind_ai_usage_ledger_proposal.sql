-- PROPOSAL ONLY — OpenMind AI usage ledger foundation.
-- Do not apply until generated/validated as a canonical migration using the Supabase CLI,
-- rehearsed against PostgreSQL 17, and reconciled with the target migration history.
-- This schema does not enable AI generation or imply a provider is configured.

create table if not exists public.gh_openmind_ai_usage_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  idempotency_key text not null check (char_length(idempotency_key) between 12 and 128),
  period_start date not null,
  reserved_tokens integer not null check (reserved_tokens between 1 and 12000),
  actual_tokens integer check (actual_tokens is null or actual_tokens between 0 and 12000),
  status text not null check (status in ('reserved','settled','released')),
  model_key text,
  provider_request_id text,
  created_at timestamptz not null default now(),
  settled_at timestamptz,
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  unique (user_id, idempotency_key)
);
create index if not exists gh_openmind_ai_usage_user_period_idx
  on public.gh_openmind_ai_usage_ledger(user_id, period_start, status);
alter table public.gh_openmind_ai_usage_ledger enable row level security;
revoke all on public.gh_openmind_ai_usage_ledger from anon, authenticated;
grant select, insert, update on public.gh_openmind_ai_usage_ledger to service_role;

create or replace function public.gh_openmind_ai_reserve_usage(
  p_user_id text, p_idempotency_key text, p_reserved_tokens integer
) returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  v_period date := date_trunc('month', now() at time zone 'utc')::date;
  v_existing public.gh_openmind_ai_usage_ledger%rowtype;
  v_requests integer; v_tokens bigint; v_id uuid;
begin
  if current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role' then
    raise exception 'service_role_required' using errcode = '42501';
  end if;
  if p_user_id is null or length(p_user_id) not between 1 and 160
     or p_idempotency_key is null or length(p_idempotency_key) not between 12 and 128
     or p_reserved_tokens is null or p_reserved_tokens not between 1 and 12000 then
    raise exception 'invalid_reservation' using errcode = '22023';
  end if;
  if not exists (select 1 from public.premium_service_subscriptions s
    where s.user_id = p_user_id and s.service_key = 'greenhaven_premium'
      and s.provider = 'pi_subscription_v1' and s.provider_service_id = '573'
      and s.verified_at is not null and s.status in ('active','trialing')
      and (s.current_period_end > now() or (s.status = 'trialing' and s.trial_end > now()))
      and 'openmind_ai_assistant' = any(coalesce(s.entitlement_keys, '{}'::text[]))) then
    return jsonb_build_object('ok',false,'reason','premium_required');
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id || ':' || v_period::text, 0));
  select * into v_existing from public.gh_openmind_ai_usage_ledger
    where user_id = p_user_id and idempotency_key = p_idempotency_key for update;
  if found then
    if v_existing.period_start <> v_period or v_existing.reserved_tokens <> p_reserved_tokens then
      return jsonb_build_object('ok',false,'reason','idempotency_conflict');
    end if;
    if v_existing.status = 'reserved' and v_existing.expires_at <= now() then
      update public.gh_openmind_ai_usage_ledger set status='released', settled_at=now() where id=v_existing.id;
      return jsonb_build_object('ok',false,'reason','reservation_expired');
    end if;
    return jsonb_build_object('ok',v_existing.status <> 'released','reservation_id',v_existing.id,'status',v_existing.status,'reserved_tokens',v_existing.reserved_tokens,'replayed',true);
  end if;
  select count(*), coalesce(sum(case when status='settled' then actual_tokens else reserved_tokens end),0)
    into v_requests, v_tokens from public.gh_openmind_ai_usage_ledger
    where user_id=p_user_id and period_start=v_period
      and (status='settled' or (status='reserved' and expires_at > now()));
  if v_requests >= 100 then return jsonb_build_object('ok',false,'reason','monthly_request_limit','request_limit',100); end if;
  if v_tokens + p_reserved_tokens > 100000 then return jsonb_build_object('ok',false,'reason','monthly_token_limit','token_limit',100000); end if;
  insert into public.gh_openmind_ai_usage_ledger(user_id,idempotency_key,period_start,reserved_tokens,status)
    values(p_user_id,p_idempotency_key,v_period,p_reserved_tokens,'reserved') returning id into v_id;
  return jsonb_build_object('ok',true,'reservation_id',v_id,'status','reserved','reserved_tokens',p_reserved_tokens,'replayed',false);
end $$;

create or replace function public.gh_openmind_ai_settle_usage(
  p_user_id text, p_reservation_id uuid, p_actual_tokens integer, p_model_key text, p_provider_request_id text
) returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_row public.gh_openmind_ai_usage_ledger%rowtype;
begin
  if current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role' then raise exception 'service_role_required' using errcode='42501'; end if;
  if p_user_id is null or p_reservation_id is null or p_actual_tokens is null or p_actual_tokens < 0 or p_actual_tokens > 12000
     or p_model_key is null or length(p_model_key) > 100 or p_provider_request_id is null or length(p_provider_request_id) > 160 then
    raise exception 'invalid_settlement' using errcode='22023'; end if;
  select * into v_row from public.gh_openmind_ai_usage_ledger where id=p_reservation_id and user_id=p_user_id for update;
  if not found then return jsonb_build_object('ok',false,'reason','reservation_not_found'); end if;
  if v_row.status='settled' then
    if v_row.actual_tokens <> p_actual_tokens or v_row.provider_request_id <> p_provider_request_id then return jsonb_build_object('ok',false,'reason','settlement_conflict'); end if;
    return jsonb_build_object('ok',true,'status','settled','replayed',true);
  end if;
  if v_row.status <> 'reserved' or v_row.expires_at <= now() then return jsonb_build_object('ok',false,'reason','reservation_not_active'); end if;
  if p_actual_tokens > v_row.reserved_tokens then return jsonb_build_object('ok',false,'reason','actual_exceeds_reserved'); end if;
  update public.gh_openmind_ai_usage_ledger set status='settled',actual_tokens=p_actual_tokens,model_key=p_model_key,provider_request_id=p_provider_request_id,settled_at=now() where id=v_row.id;
  return jsonb_build_object('ok',true,'status','settled','replayed',false);
end $$;

create or replace function public.gh_openmind_ai_release_usage(p_user_id text,p_reservation_id uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_status text;
begin
  if current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role' then raise exception 'service_role_required' using errcode='42501'; end if;
  update public.gh_openmind_ai_usage_ledger set status='released',settled_at=now()
    where id=p_reservation_id and user_id=p_user_id and status='reserved' returning status into v_status;
  if v_status is null then
    select status into v_status from public.gh_openmind_ai_usage_ledger where id=p_reservation_id and user_id=p_user_id;
  end if;
  return jsonb_build_object('ok',v_status in ('released','settled'),'status',v_status);
end $$;

create or replace function public.gh_openmind_ai_usage_summary(p_user_id text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_period date := date_trunc('month', now() at time zone 'utc')::date; v_requests integer; v_tokens bigint; v_reserved bigint;
begin
  if current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role' then raise exception 'service_role_required' using errcode='42501'; end if;
  if p_user_id is null or length(p_user_id) not between 1 and 160 then raise exception 'invalid_user' using errcode='22023'; end if;
  select count(*) filter (where status='settled'), coalesce(sum(actual_tokens) filter (where status='settled'),0),
         coalesce(sum(reserved_tokens) filter (where status='reserved' and expires_at > now()),0)
    into v_requests,v_tokens,v_reserved from public.gh_openmind_ai_usage_ledger where user_id=p_user_id and period_start=v_period;
  return jsonb_build_object('period_start',v_period,'requests_used',v_requests,'requests_limit',100,'tokens_used',v_tokens,'tokens_reserved',v_reserved,'tokens_limit',100000);
end $$;

revoke all on function public.gh_openmind_ai_reserve_usage(text,text,integer) from public, anon, authenticated;
revoke all on function public.gh_openmind_ai_settle_usage(text,uuid,integer,text,text) from public, anon, authenticated;
revoke all on function public.gh_openmind_ai_release_usage(text,uuid) from public, anon, authenticated;
revoke all on function public.gh_openmind_ai_usage_summary(text) from public, anon, authenticated;
grant execute on function public.gh_openmind_ai_reserve_usage(text,text,integer) to service_role;
grant execute on function public.gh_openmind_ai_settle_usage(text,uuid,integer,text,text) to service_role;
grant execute on function public.gh_openmind_ai_release_usage(text,uuid) to service_role;
grant execute on function public.gh_openmind_ai_usage_summary(text) to service_role;
