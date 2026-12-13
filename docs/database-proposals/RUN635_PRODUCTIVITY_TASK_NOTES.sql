-- RUN635 / Phase C: private, append-only task discussion notes.
-- REVIEW REQUIRED — proposal only; do not apply automatically.
-- Notes are owned by the same account as their task. The API verifies task
-- ownership before reads/writes. Notes intentionally have no edit/delete API.

create table if not exists public.gh_productivity_task_notes (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.gh_productivity_tasks(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists gh_productivity_task_notes_owner_task_created_idx
  on public.gh_productivity_task_notes(owner_id, task_id, created_at desc);

alter table public.gh_productivity_task_notes enable row level security;
revoke all on public.gh_productivity_task_notes from anon, authenticated;
grant select, insert on public.gh_productivity_task_notes to service_role;

-- No public policies: access is through the authenticated, owner-checking server API.
-- Deleting a task cascades its private notes; deleting a user cascades their records.
