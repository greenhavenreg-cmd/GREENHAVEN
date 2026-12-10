-- RUN632 / Phase C Automation Studio saved workflow definitions.
-- REVIEW REQUIRED: proposal only; no trigger or execution queue is created.
-- RUN632 / Phase C Automation Studio: saved manual workflow definitions only.
-- No trigger or execution queue is created in this tranche.
create table if not exists public.gh_productivity_workflows (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 100),
  description text not null default '' check (char_length(description) <= 500),
  steps jsonb not null check (jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) between 1 and 12),
  status text not null default 'draft' check (status in ('draft','paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists gh_productivity_workflows_owner_updated_idx
  on public.gh_productivity_workflows(owner_id, updated_at desc);
alter table public.gh_productivity_workflows enable row level security;
revoke all on public.gh_productivity_workflows from anon, authenticated;
grant select, insert, update, delete on public.gh_productivity_workflows to service_role;
