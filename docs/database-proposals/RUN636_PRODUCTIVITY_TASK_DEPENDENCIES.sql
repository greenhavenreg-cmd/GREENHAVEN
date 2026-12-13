-- RUN636 / Phase C: owner-scoped task prerequisite graph.
-- REVIEW REQUIRED — proposal only; do not apply automatically.
-- Dependencies are informational planning constraints. This migration does not
-- auto-block tasks, execute workflows, send reminders, or create background jobs.

create table if not exists public.gh_productivity_task_dependencies (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.gh_productivity_tasks(id) on delete cascade,
  depends_on_task_id uuid not null references public.gh_productivity_tasks(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint gh_productivity_task_dependencies_not_self check (task_id <> depends_on_task_id),
  constraint gh_productivity_task_dependencies_unique unique (owner_id, task_id, depends_on_task_id)
);
create index if not exists gh_productivity_task_dependencies_owner_task_idx
  on public.gh_productivity_task_dependencies(owner_id, task_id);
create index if not exists gh_productivity_task_dependencies_owner_prerequisite_idx
  on public.gh_productivity_task_dependencies(owner_id, depends_on_task_id);
alter table public.gh_productivity_task_dependencies enable row level security;
revoke all on public.gh_productivity_task_dependencies from anon, authenticated;
grant select, insert, delete on public.gh_productivity_task_dependencies to service_role;
-- The authenticated API validates ownership of both tasks and checks for graph
-- cycles before insertion. No client role receives direct table access.

-- Composite ownership FKs ensure a privileged API bug cannot create a cross-owner edge.
create unique index if not exists gh_productivity_tasks_owner_id_id_uidx
  on public.gh_productivity_tasks(owner_id, id);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'gh_productivity_task_dependencies_task_owner_fkey' and conrelid = 'public.gh_productivity_task_dependencies'::regclass) then
    alter table public.gh_productivity_task_dependencies
      add constraint gh_productivity_task_dependencies_task_owner_fkey
      foreign key (owner_id, task_id) references public.gh_productivity_tasks(owner_id, id)
      on delete cascade not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'gh_productivity_task_dependencies_prerequisite_owner_fkey' and conrelid = 'public.gh_productivity_task_dependencies'::regclass) then
    alter table public.gh_productivity_task_dependencies
      add constraint gh_productivity_task_dependencies_prerequisite_owner_fkey
      foreign key (owner_id, depends_on_task_id) references public.gh_productivity_tasks(owner_id, id)
      on delete cascade not valid;
  end if;
end $$;
alter table public.gh_productivity_task_dependencies
  validate constraint gh_productivity_task_dependencies_task_owner_fkey;
alter table public.gh_productivity_task_dependencies
  validate constraint gh_productivity_task_dependencies_prerequisite_owner_fkey;

-- Serialize graph writes per owner and reject cycles in the database as well as
-- the API. The transaction-scoped advisory lock closes concurrent-insert races.
create or replace function public.gh_productivity_prevent_dependency_cycle()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  creates_cycle boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 0));
  with recursive reachable(task_id) as (
    select new.depends_on_task_id
    union
    select edge.depends_on_task_id
    from public.gh_productivity_task_dependencies edge
    join reachable current_node on edge.task_id = current_node.task_id
    where edge.owner_id = new.owner_id
  )
  select exists(select 1 from reachable where task_id = new.task_id)
    into creates_cycle;
  if creates_cycle then
    raise exception 'PRODUCTIVITY_DEPENDENCY_CYCLE' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.gh_productivity_prevent_dependency_cycle() from public, anon, authenticated;
drop trigger if exists gh_productivity_task_dependency_cycle_guard on public.gh_productivity_task_dependencies;
create trigger gh_productivity_task_dependency_cycle_guard
before insert or update of owner_id, task_id, depends_on_task_id
on public.gh_productivity_task_dependencies
for each row execute function public.gh_productivity_prevent_dependency_cycle();
