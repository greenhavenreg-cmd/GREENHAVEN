-- RUN630 proposal only. Do not apply until the testnet migration owner approves.
-- Cloud drafts are accessed only through authenticated server routes using the
-- server-held service role. No browser client receives service-role credentials.

create table if not exists public.gh_creator_cloud_drafts (
  owner_id text not null,
  draft_id text not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gh_creator_cloud_drafts_owner_draft_pk primary key (owner_id, draft_id),
  constraint gh_creator_cloud_drafts_id_format check (draft_id ~ '^draft-[A-Za-z0-9_-]{6,100}$'),
  constraint gh_creator_cloud_drafts_payload_object check (jsonb_typeof(payload) = 'object'),
  constraint gh_creator_cloud_drafts_payload_size check (octet_length(payload::text) <= 65536)
);

create index if not exists gh_creator_cloud_drafts_owner_updated_idx
  on public.gh_creator_cloud_drafts (owner_id, updated_at desc);

alter table public.gh_creator_cloud_drafts enable row level security;

-- No anon/authenticated policies. API access is owner-filtered server-side.
revoke all on table public.gh_creator_cloud_drafts from public, anon, authenticated;
grant select, insert, update, delete on table public.gh_creator_cloud_drafts to service_role;

comment on table public.gh_creator_cloud_drafts is
  'Private creator draft snapshots. Access only through authenticated server API; never published by syncing.';
