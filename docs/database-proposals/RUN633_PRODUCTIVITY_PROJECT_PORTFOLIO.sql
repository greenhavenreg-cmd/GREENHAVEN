-- RUN633 / Phase C: named project portfolio and productivity intelligence.
-- REVIEW REQUIRED — proposal only. Do not apply until the target Testnet
-- baseline, service-role grants and current entitlement catalogue are reviewed.
-- This adds first-class project records while preserving legacy task grouping
-- through project_label; deleting a project never deletes its task records.

create table if not exists public.gh_productivity_projects (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 100),
  description text not null default '' check (char_length(description) <= 1000),
  color text not null default '#2563eb' check (color in ('#2563eb','#0891b2','#059669','#7c3aed','#d97706','#dc2626','#64748b')),
  status text not null default 'active' check (status in ('active','paused','completed','archived')),
  start_at timestamptz,
  target_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gh_productivity_projects_date_order check (start_at is null or target_at is null or target_at >= start_at)
);

create index if not exists gh_productivity_projects_owner_updated_idx
  on public.gh_productivity_projects(owner_id, updated_at desc);
create index if not exists gh_productivity_projects_owner_status_target_idx
  on public.gh_productivity_projects(owner_id, status, target_at asc nulls last);

alter table public.gh_productivity_projects enable row level security;
revoke all on public.gh_productivity_projects from anon, authenticated;
grant select, insert, update, delete on public.gh_productivity_projects to service_role;

-- Keep legacy task labels as the cross-surface grouping key. The app's project
-- cards explicitly explain that the project name must match the task label.
create index if not exists gh_productivity_tasks_owner_project_label_idx
  on public.gh_productivity_tasks(owner_id, project_label, status);

-- Premium service remains additive and distinct from Free/VIP/VVIP membership.
-- Do not update subscription rows here. Entitlement rollout must be separately
-- verified against provider-backed, currently valid subscriptions.
