-- RUN679 Mainnet policy and FK-index cleanup.
-- Applied to the dedicated Mainnet Supabase project on 2026-12-11.
-- Safe additive indexes and duplicate deny-policy cleanup only.
-- This source file is recorded for backup/reconciliation; DO NOT replay on Mainnet.

begin;

-- Both policies previously denied all client operations. Keep the canonical policy.
drop policy if exists ghc_global_demand_no_client
  on public.ghc_global_emission_demand;

create index if not exists idx_gh_call_sessions_conversation_id_fk
  on public.gh_call_sessions (conversation_id);
create index if not exists idx_gh_marketplace_listing_questions_listing_id_fk
  on public.gh_marketplace_listing_questions (listing_id);
create index if not exists idx_gh_marketplace_offers_converted_order_id_fk
  on public.gh_marketplace_offers (converted_order_id);
create index if not exists idx_gh_marketplace_offers_variant_id_fk
  on public.gh_marketplace_offers (variant_id);
create index if not exists idx_gh_marketplace_orders_negotiated_offer_id_fk
  on public.gh_marketplace_orders (negotiated_offer_id);
create index if not exists idx_gh_marketplace_orders_variant_id_fk
  on public.gh_marketplace_orders (variant_id);
create index if not exists idx_gh_messaging_group_invites_conversation_id_fk
  on public.gh_messaging_group_invites (conversation_id);
create index if not exists idx_gh_post_comments_parent_id_fk
  on public.gh_post_comments (parent_id);
create index if not exists idx_gh_post_comments_post_id_fk
  on public.gh_post_comments (post_id);
create index if not exists idx_gh_posts_quote_of_post_id_fk
  on public.gh_posts (quote_of_post_id);
create index if not exists idx_gh_saves_post_id_fk
  on public.gh_saves (post_id);
create index if not exists idx_ghc_connection_contexts_request_id_fk
  on public.ghc_connection_contexts (request_id);

commit;
