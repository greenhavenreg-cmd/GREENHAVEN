-- RUN637 / Phase C: owner-scoped project milestones and deliverable checkpoints.
-- REVIEW REQUIRED — proposal only. Apply only after RUN631/RUN633 project tables
-- and the current Testnet migration baseline have been independently verified.
create unique index if not exists gh_productivity_projects_owner_id_id_uidx
  on public.gh_productivity_projects(owner_id, id);
create table if not exists public.gh_productivity_milestones (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null,
  title text not null check (char_length(title) between 2 and 140),
  description text not null default '' check (char_length(description) <= 1200),
  status text not null default 'planned' check (status in ('planned','in_progress','at_risk','done')),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gh_productivity_milestones_completed_consistency check ((status = 'done') = (completed_at is not null)),
  constraint gh_productivity_milestones_project_owner_fkey
    foreign key (owner_id, project_id)
    references public.gh_productivity_projects(owner_id, id) on delete cascade
);
create index if not exists gh_productivity_milestones_owner_project_due_idx
  on public.gh_productivity_milestones(owner_id, project_id, due_at asc nulls last);
create index if not exists gh_productivity_milestones_owner_status_due_idx
  on public.gh_productivity_milestones(owner_id, status, due_at asc nulls last);
alter table public.gh_productivity_milestones enable row level security;
revoke all on public.gh_productivity_milestones from anon, authenticated;
grant select, insert, update, delete on public.gh_productivity_milestones to service_role;
