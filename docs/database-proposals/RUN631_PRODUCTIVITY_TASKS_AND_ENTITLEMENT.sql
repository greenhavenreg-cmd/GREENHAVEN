-- RUN631 / Phase C: Productivity Pro task workspace foundation.
-- REVIEW REQUIRED: proposal only. Do not apply until schema, entitlement and
-- service-role REST access have been reviewed against the target Testnet DB.
create table if not exists public.gh_productivity_tasks (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 160),
  description text not null default '' check (char_length(description) <= 2000),
  status text not null default 'todo' check (status in ('todo','in_progress','blocked','done')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  due_at timestamptz,
  project_label text check (project_label is null or char_length(project_label) <= 80),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gh_productivity_tasks_completion_consistent check ((status = 'done') = (completed_at is not null))
);
create index if not exists gh_productivity_tasks_owner_updated_idx
  on public.gh_productivity_tasks(owner_id, updated_at desc);
create index if not exists gh_productivity_tasks_owner_status_due_idx
  on public.gh_productivity_tasks(owner_id, status, due_at asc nulls last);
alter table public.gh_productivity_tasks enable row level security;
revoke all on public.gh_productivity_tasks from anon, authenticated;
grant select, insert, update, delete on public.gh_productivity_tasks to service_role;

-- Premium remains additive and independent of Free/VIP/VVIP membership.
-- Only verified, currently active/trialing subscriptions for the configured
-- GreenHaven Premium service receive this new capability when this proposal is approved.
alter table public.premium_service_subscriptions
  alter column entitlement_keys set default array[
    'marketplace_pro_dashboard','marketplace_bulk_tools','marketplace_inventory_intelligence',
    'curation_studio','curation_collections','curation_analytics',
    'creator_analytics','creator_content_export','research_report_export',
    'openmind_ai_assistant','productivity_workspace'
  ]::text[];
update public.premium_service_subscriptions
set entitlement_keys = array(
  select distinct entitlement_key from unnest(coalesce(entitlement_keys, '{}'::text[]) || array['productivity_workspace']::text[]) as expanded(entitlement_key)
  order by entitlement_key
), updated_at = now()
where service_key = 'greenhaven_premium'
  and provider = 'pi_subscription_v1'
  and provider_service_id = '573'
  and verified_at is not null
  and status in ('active','trialing')
  and (current_period_end > now() or (status = 'trialing' and trial_end > now()));

