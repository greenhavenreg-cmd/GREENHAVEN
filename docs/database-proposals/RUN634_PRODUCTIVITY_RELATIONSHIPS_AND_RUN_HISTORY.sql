-- RUN634 / Phase C: first-class project-task relationship and manual workflow audit.
-- REVIEW REQUIRED — proposal only. Do not apply automatically.
-- Existing task records and project_label values are preserved. Project deletion
-- only clears project_id; task content and its legacy label remain intact.

alter table public.gh_productivity_tasks
  add column if not exists project_id uuid;

-- Add the FK idempotently, scoped to the project's UUID primary key.
do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'gh_productivity_tasks_project_id_fkey'
      and conrelid = 'public.gh_productivity_tasks'::regclass
  ) then
    alter table public.gh_productivity_tasks
      add constraint gh_productivity_tasks_project_id_fkey
      foreign key (project_id) references public.gh_productivity_projects(id)
      on delete set null not valid;
  end if;
end $$;

create index if not exists gh_productivity_tasks_owner_project_id_status_idx
  on public.gh_productivity_tasks(owner_id, project_id, status);

-- Conservative one-time backfill: link only exact, unique owner/name matches.
with unique_project_names as (
  select owner_id, lower(btrim(name)) as normalized_name, min(id::text)::uuid as project_id
  from public.gh_productivity_projects
  group by owner_id, lower(btrim(name))
  having count(*) = 1
)
update public.gh_productivity_tasks t
set project_id = p.project_id
from unique_project_names p
where t.owner_id = p.owner_id
  and t.project_id is null
  and lower(btrim(coalesce(t.project_label, ''))) = p.normalized_name;

alter table public.gh_productivity_tasks
  validate constraint gh_productivity_tasks_project_id_fkey;

create table if not exists public.gh_productivity_workflow_runs (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  workflow_id uuid references public.gh_productivity_workflows(id) on delete set null,
  workflow_name text not null check (char_length(workflow_name) between 2 and 100),
  status text not null check (status in ('manual_completed')),
  request_key uuid not null,
  completed_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint gh_productivity_workflow_runs_owner_request_unique unique (owner_id, request_key)
);
create index if not exists gh_productivity_workflow_runs_owner_created_idx
  on public.gh_productivity_workflow_runs(owner_id, created_at desc);

alter table public.gh_productivity_workflow_runs enable row level security;
revoke all on public.gh_productivity_workflow_runs from anon, authenticated;
grant select, insert on public.gh_productivity_workflow_runs to service_role;

-- This table is an audit ledger only. No scheduler, trigger, notification,
-- payment, publishing, code execution, or third-party side effect is enabled.
