-- RUN638 / Phase C: integrated team collaboration, assignment, recurrence,
-- reminder queue, team reporting, and manual approval workflows.
-- PROPOSAL ONLY. Requires RUN631-RUN637 schema in order. Review and test on
-- an isolated Testnet DB before adding to canonical migrations.

-- Project membership is the workspace boundary. The project owner is always
-- the owner role; invitees are addressed by verified auth.users UUID, never email.
create table if not exists public.gh_productivity_project_members (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null,
  member_user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','editor','member','viewer')),
  status text not null default 'active' check (status in ('active','suspended')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gh_productivity_project_members_not_owner check (member_user_id <> owner_id),
  constraint gh_productivity_project_members_project_owner_fkey foreign key (owner_id,project_id)
    references public.gh_productivity_projects(owner_id,id) on delete cascade,
  constraint gh_productivity_project_members_unique unique(project_id,member_user_id)
);
create index if not exists gh_productivity_members_user_status_idx on public.gh_productivity_project_members(member_user_id,status);
create index if not exists gh_productivity_members_owner_project_idx on public.gh_productivity_project_members(owner_id,project_id,status);

create table if not exists public.gh_productivity_invitations (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null,
  invitee_user_id uuid not null references auth.users(id) on delete cascade,
  invited_by uuid references auth.users(id) on delete set null,
  role text not null check (role in ('admin','editor','member','viewer')),
  status text not null default 'pending' check (status in ('pending','accepted','revoked','expired')),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gh_productivity_invitations_project_owner_fkey foreign key (owner_id,project_id)
    references public.gh_productivity_projects(owner_id,id) on delete cascade,
  constraint gh_productivity_invitations_not_owner check (invitee_user_id <> owner_id),
  constraint gh_productivity_invitations_acceptance_consistent check ((status='accepted') = (accepted_at is not null))
);
create unique index if not exists gh_productivity_invitations_pending_unique
  on public.gh_productivity_invitations(project_id,invitee_user_id) where status='pending';
create index if not exists gh_productivity_invitations_inbox_idx on public.gh_productivity_invitations(invitee_user_id,status,expires_at);

alter table public.gh_productivity_tasks add column if not exists assigned_to uuid references auth.users(id) on delete set null;
alter table public.gh_productivity_tasks add column if not exists recurrence_rule_id uuid;
create index if not exists gh_productivity_tasks_assignee_status_due_idx on public.gh_productivity_tasks(assigned_to,status,due_at);

create unique index if not exists gh_productivity_tasks_id_owner_uidx on public.gh_productivity_tasks(id,owner_id);

create table if not exists public.gh_productivity_recurrence_rules (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid,
  source_task_id uuid not null,
  frequency text not null check (frequency in ('daily','weekly','monthly')),
  interval_count integer not null default 1 check (interval_count between 1 and 30),
  weekdays smallint[] not null default '{}',
  day_of_month smallint check (day_of_month is null or day_of_month between 1 and 31),
  starts_on date not null,
  ends_on date,
  next_occurrence_on date not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gh_productivity_recurrence_source_fkey foreign key (source_task_id,owner_id)
    references public.gh_productivity_tasks(id,owner_id) on delete cascade,
  constraint gh_productivity_recurrence_project_owner_fkey foreign key (owner_id,project_id)
    references public.gh_productivity_projects(owner_id,id) on delete cascade,
  constraint gh_productivity_recurrence_date_order check (ends_on is null or ends_on >= starts_on),
  constraint gh_productivity_recurrence_weekdays_valid check (cardinality(weekdays) <= 7 and weekdays <@ array[0,1,2,3,4,5,6]::smallint[]),
  constraint gh_productivity_recurrence_next_after_start check (next_occurrence_on >= starts_on),
  constraint gh_productivity_recurrence_frequency_fields check ((frequency='weekly' or cardinality(weekdays)=0) and (frequency='monthly' or day_of_month is null))
);
create index if not exists gh_productivity_recurrence_due_idx on public.gh_productivity_recurrence_rules(active,next_occurrence_on);
create unique index if not exists gh_productivity_recurrence_one_active_per_task_idx on public.gh_productivity_recurrence_rules(owner_id,source_task_id) where active=true;
create unique index if not exists gh_productivity_recurrence_id_owner_uidx on public.gh_productivity_recurrence_rules(id,owner_id);

do $$ begin
  if not exists (select 1 from pg_constraint where conname='gh_productivity_tasks_recurrence_rule_fkey' and conrelid='public.gh_productivity_tasks'::regclass) then
    alter table public.gh_productivity_tasks add constraint gh_productivity_tasks_recurrence_rule_fkey
      foreign key (recurrence_rule_id) references public.gh_productivity_recurrence_rules(id) on delete set null not valid;
  end if;
end $$;
alter table public.gh_productivity_tasks validate constraint gh_productivity_tasks_recurrence_rule_fkey;
create index if not exists gh_productivity_tasks_recurrence_rule_idx on public.gh_productivity_tasks(recurrence_rule_id);

create table if not exists public.gh_productivity_task_occurrences (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  rule_id uuid not null,
  source_task_id uuid not null,
  generated_task_id uuid not null,
  occurrence_on date not null,
  created_at timestamptz not null default now(),
  constraint gh_productivity_occurrences_unique unique(rule_id,occurrence_on),
  constraint gh_productivity_occurrences_generated_unique unique(generated_task_id),
  constraint gh_productivity_occurrences_rule_owner_fkey foreign key (rule_id,owner_id)
    references public.gh_productivity_recurrence_rules(id,owner_id) on delete cascade,
  constraint gh_productivity_occurrences_source_fkey foreign key (source_task_id,owner_id)
    references public.gh_productivity_tasks(id,owner_id) on delete cascade,
  constraint gh_productivity_occurrences_generated_fkey foreign key (generated_task_id,owner_id)
    references public.gh_productivity_tasks(id,owner_id) on delete cascade
);

create table if not exists public.gh_productivity_reminder_preferences (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  in_app_enabled boolean not null default true,
  quiet_start time,
  quiet_end time,
  timezone text not null default 'UTC' check (char_length(timezone) between 1 and 64),
  updated_at timestamptz not null default now(),
  constraint gh_productivity_reminder_quiet_pair check ((quiet_start is null) = (quiet_end is null))
);
-- Durable queue only: delivery worker/provider intentionally remains disabled.
create table if not exists public.gh_productivity_reminder_queue (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid,
  project_id uuid,
  reminder_kind text not null check (reminder_kind in ('task_due','milestone_due','approval_pending')),
  due_at timestamptz not null,
  status text not null default 'queued' check (status in ('queued','cancelled','delivered','failed')),
  payload jsonb not null default '{}'::jsonb check (pg_column_size(payload) <= 4096),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gh_productivity_reminder_task_fkey foreign key (task_id,owner_id)
    references public.gh_productivity_tasks(id,owner_id) on delete cascade,
  constraint gh_productivity_reminder_project_owner_fkey foreign key (owner_id,project_id)
    references public.gh_productivity_projects(owner_id,id) on delete cascade,
  constraint gh_productivity_reminder_task_kind_consistent check ((reminder_kind='task_due') = (task_id is not null))
);
create unique index if not exists gh_productivity_reminder_dedupe_idx
  on public.gh_productivity_reminder_queue(owner_id,recipient_user_id,reminder_kind,coalesce(task_id,'00000000-0000-0000-0000-000000000000'::uuid),coalesce(project_id,'00000000-0000-0000-0000-000000000000'::uuid),coalesce(payload->>'subjectId',''),due_at) where status='queued';
create index if not exists gh_productivity_reminder_queue_due_idx on public.gh_productivity_reminder_queue(status,due_at);
create index if not exists gh_productivity_reminder_owner_due_idx on public.gh_productivity_reminder_queue(owner_id,status,due_at);
create index if not exists gh_productivity_reminder_recipient_due_idx on public.gh_productivity_reminder_queue(recipient_user_id,status,due_at);

create table if not exists public.gh_productivity_approvals (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null,
  requested_by uuid references auth.users(id) on delete set null,
  reviewer_user_id uuid references auth.users(id) on delete set null,
  subject_type text not null check (subject_type in ('task','milestone','workflow')),
  subject_id uuid not null,
  title text not null check (char_length(title) between 2 and 160),
  details text not null default '' check (char_length(details) <= 2000),
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  decision_note text not null default '' check (char_length(decision_note) <= 1000),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gh_productivity_approvals_project_owner_fkey foreign key (owner_id,project_id)
    references public.gh_productivity_projects(owner_id,id) on delete cascade,
  constraint gh_productivity_approvals_decision_consistent check ((status in ('approved','rejected')) = (decided_at is not null)),
  constraint gh_productivity_approvals_distinct_participants check (requested_by <> reviewer_user_id)
);
create index if not exists gh_productivity_approvals_reviewer_idx on public.gh_productivity_approvals(reviewer_user_id,status,created_at desc);
create index if not exists gh_productivity_approvals_requester_idx on public.gh_productivity_approvals(requested_by,status,created_at desc);
create index if not exists gh_productivity_approvals_project_idx on public.gh_productivity_approvals(owner_id,project_id,status);

create table if not exists public.gh_productivity_activity (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null,
  actor_user_id uuid references auth.users(id) on delete set null,
  event_type text not null check (event_type in ('member_invited','member_joined','member_role_changed','member_removed','invitation_revoked','task_assigned','task_completed','task_updated','milestone_updated','approval_requested','approval_decided','recurrence_generated')),
  subject_id uuid,
  summary text not null check (char_length(summary) between 2 and 240),
  created_at timestamptz not null default now(),
  constraint gh_productivity_activity_project_owner_fkey foreign key (owner_id,project_id)
    references public.gh_productivity_projects(owner_id,id) on delete cascade
);
create index if not exists gh_productivity_activity_project_created_idx on public.gh_productivity_activity(project_id,created_at desc);

-- Service-role API is the only write path. RLS remains enabled as defence in depth.
do $$ declare t text; begin
  foreach t in array array['gh_productivity_project_members','gh_productivity_invitations','gh_productivity_recurrence_rules','gh_productivity_task_occurrences','gh_productivity_reminder_preferences','gh_productivity_reminder_queue','gh_productivity_approvals','gh_productivity_activity'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on table public.%I from public, anon, authenticated',t);
    execute format('grant select, insert, update, delete on table public.%I to service_role',t);
  end loop;
end $$;
-- Task columns are service-role mediated like the existing productivity task table.
revoke all on public.gh_productivity_tasks from anon, authenticated;
grant select, insert, update, delete on public.gh_productivity_tasks to service_role;

-- No trigger or cron worker is installed. Reminder delivery, scheduled recurrence,
-- automatic workflow execution, email, push, publication and payments stay disabled.


-- Atomic, duplicate-safe manual occurrence generation. This is deliberately
-- not scheduled; the authenticated API invokes it only after an explicit user action.
create or replace function public.gh_productivity_generate_occurrences(p_owner_id uuid,p_rule_id uuid,p_limit integer default 10)
returns integer language plpgsql security invoker set search_path = public, pg_temp as $$
declare r public.gh_productivity_recurrence_rules%rowtype; src public.gh_productivity_tasks%rowtype;
  d date; next_d date; created_count integer := 0; generated_id uuid;
begin
  if p_limit < 1 or p_limit > 30 then raise exception 'INVALID_LIMIT'; end if;
  select * into r from public.gh_productivity_recurrence_rules where id=p_rule_id and owner_id=p_owner_id and active=true for update;
  if not found then raise exception 'RULE_NOT_FOUND'; end if;
  select * into src from public.gh_productivity_tasks where id=r.source_task_id and owner_id=p_owner_id;
  if not found then raise exception 'SOURCE_TASK_NOT_FOUND'; end if;
  d := r.next_occurrence_on;
  for i in 1..p_limit loop
    exit when r.ends_on is not null and d > r.ends_on;
    generated_id := gen_random_uuid();
    insert into public.gh_productivity_tasks(id,owner_id,title,description,status,priority,due_at,project_id,project_label,assigned_to,recurrence_rule_id,created_at,updated_at)
    values(generated_id,p_owner_id,src.title,src.description,'todo',src.priority,(d::timestamp at time zone 'UTC'),src.project_id,src.project_label,src.assigned_to,r.id,now(),now())
    on conflict do nothing;
    if found then
      insert into public.gh_productivity_task_occurrences(id,owner_id,rule_id,source_task_id,generated_task_id,occurrence_on)
      values(gen_random_uuid(),p_owner_id,r.id,r.source_task_id,generated_id,d)
      on conflict (rule_id,occurrence_on) do nothing;
      if found then created_count := created_count + 1; end if;
    end if;
    if r.frequency='daily' then next_d := d + r.interval_count;
    elsif r.frequency='weekly' then
      if cardinality(r.weekdays)>0 then
        select min(candidate::date) into next_d
        from generate_series((d+1)::timestamp,(d+14*r.interval_count)::timestamp,interval '1 day') as gs(candidate)
        where extract(dow from candidate)::smallint = any(r.weekdays)
          and (((candidate::date - r.starts_on) / 7) % r.interval_count) = 0;
      else next_d := d + (7*r.interval_count);
      end if;
    else
      next_d := (d + make_interval(months => r.interval_count))::date;
      if r.day_of_month is not null then
        next_d := make_date(extract(year from next_d)::int,extract(month from next_d)::int,
          least(r.day_of_month,extract(day from (date_trunc('month',next_d::timestamp)+interval '1 month - 1 day'))::int));
      end if;
    end if;
    exit when next_d is null or next_d <= d;
    d := next_d;
  end loop;
  update public.gh_productivity_recurrence_rules set next_occurrence_on=d,updated_at=now(),
    active=case when ends_on is not null and d > ends_on then false else active end
    where id=r.id and owner_id=p_owner_id;
  if created_count > 0 and r.project_id is not null then
    insert into public.gh_productivity_activity(id,owner_id,project_id,actor_user_id,event_type,subject_id,summary,created_at)
    values(gen_random_uuid(),p_owner_id,r.project_id,p_owner_id,'recurrence_generated',r.id,
      format('Generated %s recurring task occurrence(s)',created_count),now());
  end if;
  return created_count;
end $$;
revoke all on function public.gh_productivity_generate_occurrences(uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.gh_productivity_generate_occurrences(uuid,uuid,integer) to service_role;

-- Audit and occurrence ledgers are append-only through the service role too.
revoke update, delete on public.gh_productivity_activity from service_role;
grant select, insert on public.gh_productivity_activity to service_role;
revoke update, delete on public.gh_productivity_task_occurrences from service_role;
grant select, insert on public.gh_productivity_task_occurrences to service_role;
revoke delete on public.gh_productivity_approvals from service_role;
grant select, insert, update on public.gh_productivity_approvals to service_role;

-- Atomic invitation acceptance: membership upsert, invitation state and activity
-- commit together. Only the service-role API may invoke this function.
create or replace function public.gh_productivity_accept_invitation(p_invitation_id uuid,p_user_id uuid)
returns jsonb language plpgsql security invoker set search_path = public, pg_temp as $$
declare inv public.gh_productivity_invitations%rowtype;
begin
  select * into inv from public.gh_productivity_invitations
    where id=p_invitation_id and invitee_user_id=p_user_id for update;
  if not found then return jsonb_build_object('ok',false,'error','INVITATION_NOT_FOUND'); end if;
  if inv.status <> 'pending' then return jsonb_build_object('ok',false,'error','INVITATION_NOT_PENDING'); end if;
  if inv.expires_at <= now() then
    update public.gh_productivity_invitations set status='expired',updated_at=now() where id=inv.id;
    return jsonb_build_object('ok',false,'error','INVITATION_EXPIRED');
  end if;
  insert into public.gh_productivity_project_members(id,owner_id,project_id,member_user_id,role,status,invited_by,created_at,updated_at)
  values(gen_random_uuid(),inv.owner_id,inv.project_id,p_user_id,inv.role,'active',inv.invited_by,now(),now())
  on conflict(project_id,member_user_id) do update set role=excluded.role,status='active',invited_by=excluded.invited_by,updated_at=now();
  update public.gh_productivity_invitations set status='accepted',accepted_at=now(),updated_at=now() where id=inv.id;
  insert into public.gh_productivity_activity(id,owner_id,project_id,actor_user_id,event_type,subject_id,summary,created_at)
  values(gen_random_uuid(),inv.owner_id,inv.project_id,p_user_id,'member_joined',inv.id,'A project invitation was accepted',now());
  return jsonb_build_object('ok',true,'project_id',inv.project_id,'role',inv.role);
end $$;
revoke all on function public.gh_productivity_accept_invitation(uuid,uuid) from public,anon,authenticated;
grant execute on function public.gh_productivity_accept_invitation(uuid,uuid) to service_role;

-- Atomic reviewer decision plus audit event. The row lock and pending predicate
-- make concurrent approve/reject attempts mutually exclusive.
create or replace function public.gh_productivity_decide_approval(p_approval_id uuid,p_reviewer_user_id uuid,p_decision text,p_note text default '')
returns jsonb language plpgsql security invoker set search_path = public, pg_temp as $$
declare approval public.gh_productivity_approvals%rowtype; safe_note text;
begin
  if p_decision not in ('approved','rejected') then return jsonb_build_object('ok',false,'error','INVALID_DECISION'); end if;
  safe_note := left(coalesce(p_note,''),1000);
  select * into approval from public.gh_productivity_approvals
    where id=p_approval_id and reviewer_user_id=p_reviewer_user_id and status='pending' for update;
  if not found then return jsonb_build_object('ok',false,'error','APPROVAL_NOT_FOUND_OR_ALREADY_DECIDED'); end if;
  if not exists(select 1 from public.gh_productivity_project_members
    where project_id=approval.project_id and owner_id=approval.owner_id
      and member_user_id=p_reviewer_user_id and status='active') then
    return jsonb_build_object('ok',false,'error','ACTIVE_PROJECT_MEMBERSHIP_REQUIRED');
  end if;
  update public.gh_productivity_approvals set status=p_decision,decision_note=safe_note,decided_at=now(),updated_at=now()
    where id=approval.id;
  insert into public.gh_productivity_activity(id,owner_id,project_id,actor_user_id,event_type,subject_id,summary,created_at)
  values(gen_random_uuid(),approval.owner_id,approval.project_id,p_reviewer_user_id,'approval_decided',approval.id,
    format('Approval %s: %s',p_decision,left(approval.title,140)),now());
  return jsonb_build_object('ok',true,'id',approval.id,'status',p_decision,'title',approval.title);
end $$;
revoke all on function public.gh_productivity_decide_approval(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.gh_productivity_decide_approval(uuid,uuid,text,text) to service_role;

-- Atomic approval request plus audit event. API validation is repeated here so
-- a race with project membership removal cannot create an orphaned request.
create or replace function public.gh_productivity_request_approval(
  p_approval_id uuid,p_owner_id uuid,p_project_id uuid,p_requester_user_id uuid,
  p_reviewer_user_id uuid,p_subject_type text,p_subject_id uuid,p_title text,p_details text default ''
) returns jsonb language plpgsql security invoker set search_path = public, pg_temp as $$
declare new_approval public.gh_productivity_approvals%rowtype; safe_title text; safe_details text;
begin
  safe_title := left(btrim(coalesce(p_title,'')),160);
  safe_details := left(coalesce(p_details,''),2000);
  if p_subject_type not in ('task','milestone','workflow') or char_length(safe_title)<2
    or p_requester_user_id <> p_owner_id or p_requester_user_id=p_reviewer_user_id then
    return jsonb_build_object('ok',false,'error','INVALID_APPROVAL');
  end if;
  if not exists(select 1 from public.gh_productivity_projects where id=p_project_id and owner_id=p_owner_id) then
    return jsonb_build_object('ok',false,'error','PROJECT_NOT_FOUND');
  end if;
  if not exists(select 1 from public.gh_productivity_project_members where project_id=p_project_id
    and owner_id=p_owner_id and member_user_id=p_reviewer_user_id and status='active') then
    return jsonb_build_object('ok',false,'error','REVIEWER_NOT_ACTIVE_MEMBER');
  end if;
  if p_subject_type='task' and not exists(select 1 from public.gh_productivity_tasks
    where id=p_subject_id and owner_id=p_owner_id and project_id=p_project_id) then
    return jsonb_build_object('ok',false,'error','APPROVAL_SUBJECT_NOT_FOUND');
  elsif p_subject_type='milestone' and not exists(select 1 from public.gh_productivity_milestones
    where id=p_subject_id and owner_id=p_owner_id and project_id=p_project_id) then
    return jsonb_build_object('ok',false,'error','APPROVAL_SUBJECT_NOT_FOUND');
  elsif p_subject_type='workflow' and not exists(select 1 from public.gh_productivity_workflows
    where id=p_subject_id and owner_id=p_owner_id) then
    return jsonb_build_object('ok',false,'error','APPROVAL_SUBJECT_NOT_FOUND');
  end if;
  insert into public.gh_productivity_approvals(id,owner_id,project_id,requested_by,reviewer_user_id,subject_type,subject_id,title,details,status,decision_note,created_at,updated_at)
  values(p_approval_id,p_owner_id,p_project_id,p_requester_user_id,p_reviewer_user_id,p_subject_type,p_subject_id,safe_title,safe_details,'pending','',now(),now())
  returning * into new_approval;
  insert into public.gh_productivity_activity(id,owner_id,project_id,actor_user_id,event_type,subject_id,summary,created_at)
  values(gen_random_uuid(),p_owner_id,p_project_id,p_requester_user_id,'approval_requested',new_approval.id,
    format('Approval requested: %s',safe_title),now());
  return jsonb_build_object('ok',true,'id',new_approval.id,'title',new_approval.title,'status',new_approval.status,
    'reviewer_user_id',new_approval.reviewer_user_id,'created_at',new_approval.created_at);
end $$;
revoke all on function public.gh_productivity_request_approval(uuid,uuid,uuid,uuid,uuid,text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.gh_productivity_request_approval(uuid,uuid,uuid,uuid,uuid,text,uuid,text,text) to service_role;

-- Refresh PostgREST after all new relations and RPCs are installed.
notify pgrst, 'reload schema';
