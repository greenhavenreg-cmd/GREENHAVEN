-- RUN629 proposal only. Do NOT apply until reviewed against the current Testnet schema.
-- Durable, owner-scoped creator scheduling with worker leases and idempotent post IDs.

create table if not exists public.gh_creator_scheduled_posts (
  id text primary key,
  owner_id text not null check (length(btrim(owner_id)) between 1 and 256),
  post_id text not null unique check (post_id ~ '^post_[A-Za-z0-9_-]{6,80}$'),
  idempotency_key text not null check (length(btrim(idempotency_key)) between 16 and 160),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  scheduled_for timestamptz not null,
  next_attempt_at timestamptz,
  status text not null default 'pending' check (status in ('pending','processing','published','cancelled','failed')),
  attempts integer not null default 0 check (attempts >= 0),
  max_attempts integer not null default 8 check (max_attempts between 1 and 20),
  lease_token uuid,
  lease_expires_at timestamptz,
  published_at timestamptz,
  last_error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, idempotency_key),
  check ((status = 'processing') = (lease_token is not null and lease_expires_at is not null)),
  check ((status = 'published') = (published_at is not null))
);

create index if not exists gh_creator_scheduled_due_idx
  on public.gh_creator_scheduled_posts(coalesce(next_attempt_at, scheduled_for), id)
  where status = 'pending';
create index if not exists gh_creator_scheduled_owner_idx
  on public.gh_creator_scheduled_posts(owner_id, scheduled_for desc, id)
  where status in ('pending','processing','published','failed');
create index if not exists gh_creator_scheduled_lease_idx
  on public.gh_creator_scheduled_posts(lease_expires_at, id)
  where status = 'processing';

alter table public.gh_creator_scheduled_posts enable row level security;
revoke all on public.gh_creator_scheduled_posts from public, anon, authenticated;

create or replace function public.gh_creator_schedule_post(
  p_owner_id text, p_schedule_id text, p_idempotency_key text,
  p_payload jsonb, p_scheduled_for timestamptz
) returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_existing public.gh_creator_scheduled_posts%rowtype;
begin
  if nullif(btrim(p_owner_id),'') is null
    or p_schedule_id !~ '^sched_[A-Za-z0-9_-]{6,80}$'
    or length(coalesce(p_idempotency_key,'')) not between 16 and 160
    or jsonb_typeof(p_payload) <> 'object'
    or p_payload->>'authorId' is distinct from p_owner_id
    or (p_payload->>'id') !~ '^post_[A-Za-z0-9_-]{6,80}$'
    or length(coalesce(p_payload->>'content','')) > 5000
    or jsonb_typeof(coalesce(p_payload->'images','[]'::jsonb)) <> 'array'
    or jsonb_array_length(coalesce(p_payload->'images','[]'::jsonb)) > 10
    or p_scheduled_for < now() + interval '5 minutes'
    or p_scheduled_for > now() + interval '90 days' then
    return jsonb_build_object('ok',false,'error','INVALID_SCHEDULE');
  end if;
  if p_payload->>'visibility' not in ('public','followers','mutuals','private') then
    return jsonb_build_object('ok',false,'error','INVALID_VISIBILITY');
  end if;
  insert into public.gh_creator_scheduled_posts(id,owner_id,post_id,idempotency_key,payload,scheduled_for)
  values(p_schedule_id,p_owner_id,p_payload->>'id',p_idempotency_key,p_payload,p_scheduled_for)
  on conflict(owner_id,idempotency_key) do nothing;
  select * into v_existing from public.gh_creator_scheduled_posts
   where owner_id=p_owner_id and idempotency_key=p_idempotency_key;
  if not found then return jsonb_build_object('ok',false,'error','SCHEDULE_WRITE_FAILED'); end if;
  if v_existing.post_id is distinct from p_payload->>'id'
    or v_existing.payload->>'authorId' is distinct from p_payload->>'authorId'
    or v_existing.payload->>'content' is distinct from p_payload->>'content'
    or coalesce(v_existing.payload->'images','[]'::jsonb) is distinct from coalesce(p_payload->'images','[]'::jsonb)
    or v_existing.payload->>'video' is distinct from p_payload->>'video'
    or v_existing.payload->>'visibility' is distinct from p_payload->>'visibility'
    or v_existing.scheduled_for is distinct from p_scheduled_for then
    return jsonb_build_object('ok',false,'error','IDEMPOTENCY_CONFLICT');
  end if;
  return jsonb_build_object('ok',true,'id',v_existing.id,'postId',v_existing.post_id,
    'scheduledFor',v_existing.scheduled_for,'status',v_existing.status,'duplicate',v_existing.id <> p_schedule_id);
end $$;

create or replace function public.gh_creator_list_scheduled_posts(p_owner_id text,p_limit integer default 50)
returns setof public.gh_creator_scheduled_posts
language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if nullif(btrim(p_owner_id),'') is null or p_limit not between 1 and 100 then
    raise exception 'INVALID_SCHEDULE_LIST' using errcode='22023';
  end if;
  return query select * from public.gh_creator_scheduled_posts
    where owner_id=p_owner_id order by scheduled_for desc,id desc limit p_limit;
end $$;

create or replace function public.gh_creator_cancel_scheduled_post(p_owner_id text,p_schedule_id text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_status text;
begin
  update public.gh_creator_scheduled_posts set status='cancelled',updated_at=now()
   where id=p_schedule_id and owner_id=p_owner_id and status='pending'
   returning status into v_status;
  if v_status is null then
    select status into v_status from public.gh_creator_scheduled_posts where id=p_schedule_id and owner_id=p_owner_id;
    if v_status is null then return jsonb_build_object('ok',false,'error','NOT_FOUND'); end if;
    return jsonb_build_object('ok',false,'error','NOT_CANCELLABLE','status',v_status);
  end if;
  return jsonb_build_object('ok',true,'status',v_status);
end $$;

create or replace function public.gh_creator_claim_due_posts(p_limit integer default 10,p_lease_seconds integer default 120)
returns table(id text,owner_id text,post_id text,payload jsonb,lease_token uuid,attempts integer)
language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if p_limit not between 1 and 50 or p_lease_seconds not between 30 and 900 then
    raise exception 'INVALID_SCHEDULE_CLAIM' using errcode='22023';
  end if;
  update public.gh_creator_scheduled_posts set status='failed',lease_token=null,lease_expires_at=null,
    last_error_code=coalesce(last_error_code,'MAX_ATTEMPTS_EXCEEDED'),updated_at=now()
   where attempts >= max_attempts and (status='pending' or (status='processing' and lease_expires_at <= now()));
  return query with due as (
    select s.id from public.gh_creator_scheduled_posts s
     where (s.status='pending' and coalesce(s.next_attempt_at,s.scheduled_for) <= now())
        or (s.status='processing' and s.lease_expires_at <= now())
     order by coalesce(s.next_attempt_at,s.scheduled_for),s.id limit p_limit for update skip locked
  ) update public.gh_creator_scheduled_posts s
      set status='processing',attempts=s.attempts+1,lease_token=gen_random_uuid(),
          lease_expires_at=now()+make_interval(secs=>p_lease_seconds),updated_at=now()
     from due where s.id=due.id
   returning s.id,s.owner_id,s.post_id,s.payload,s.lease_token,s.attempts;
end $$;

create or replace function public.gh_creator_finish_scheduled_post(
  p_id text,p_lease_token uuid,p_success boolean,p_error_code text default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v public.gh_creator_scheduled_posts%rowtype;
begin
  select * into v from public.gh_creator_scheduled_posts
   where id=p_id and status='processing' and lease_token=p_lease_token and lease_expires_at > now() for update;
  if not found then return jsonb_build_object('ok',false,'error','LEASE_LOST'); end if;
  if p_success then
    update public.gh_creator_scheduled_posts set status='published',published_at=now(),lease_token=null,
      lease_expires_at=null,last_error_code=null,updated_at=now() where id=p_id;
    return jsonb_build_object('ok',true,'status','published');
  end if;
  if v.attempts >= v.max_attempts or coalesce(p_error_code,'') in ('INVALID_POST_IDENTITY','ID_CONFLICT','ID_RETIRED','INVALID_POST_CONTENT_OR_MEDIA','INVALID_VISIBILITY','EMPTY_POST','INVALID_IMAGE_REFERENCE','INVALID_ATTACHMENT_REFERENCE') then
    update public.gh_creator_scheduled_posts set status='failed',lease_token=null,lease_expires_at=null,
      last_error_code=left(coalesce(nullif(p_error_code,''),'PUBLISH_FAILED'),80),updated_at=now() where id=p_id;
    return jsonb_build_object('ok',true,'status','failed');
  end if;
  update public.gh_creator_scheduled_posts set status='pending',lease_token=null,lease_expires_at=null,
    next_attempt_at=now()+make_interval(secs=>least(3600,5*(2 ^ least(v.attempts,9))::integer)),
    last_error_code=left(coalesce(nullif(p_error_code,''),'PUBLISH_FAILED'),80),updated_at=now() where id=p_id;
  return jsonb_build_object('ok',true,'status','retry');
end $$;

revoke all on function public.gh_creator_schedule_post(text,text,text,jsonb,timestamptz) from public,anon,authenticated;
revoke all on function public.gh_creator_list_scheduled_posts(text,integer) from public,anon,authenticated;
revoke all on function public.gh_creator_cancel_scheduled_post(text,text) from public,anon,authenticated;
revoke all on function public.gh_creator_claim_due_posts(integer,integer) from public,anon,authenticated;
revoke all on function public.gh_creator_finish_scheduled_post(text,uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.gh_creator_schedule_post(text,text,text,jsonb,timestamptz) to service_role;
grant execute on function public.gh_creator_list_scheduled_posts(text,integer) to service_role;
grant execute on function public.gh_creator_cancel_scheduled_post(text,text) to service_role;
grant execute on function public.gh_creator_claim_due_posts(integer,integer) to service_role;
grant execute on function public.gh_creator_finish_scheduled_post(text,uuid,boolean,text) to service_role;

comment on table public.gh_creator_scheduled_posts is
  'Owner-scoped durable creator publishing schedule. Server-only access; dispatch worker uses lease tokens, bounded retries and stable post IDs.';
