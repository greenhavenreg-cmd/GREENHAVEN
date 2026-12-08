-- Phase B: additive Creator Pro, Research Pro and OpenMind AI entitlements.
-- Existing membership tiers and ordinary Creator/Research access remain unchanged.
alter table public.premium_service_subscriptions
  alter column entitlement_keys set default array[
    'marketplace_pro_dashboard', 'marketplace_bulk_tools', 'marketplace_inventory_intelligence',
    'curation_studio', 'curation_collections', 'curation_analytics',
    'creator_analytics', 'creator_content_export', 'research_report_export', 'openmind_ai_assistant'
  ]::text[];

-- Existing verified, currently valid Premium subscriptions receive the additive
-- product capabilities. No unverified, expired, canceled or pending row is widened.
update public.premium_service_subscriptions
set entitlement_keys = array(
  select distinct entitlement_key from unnest(coalesce(entitlement_keys, '{}'::text[]) || array[
    'creator_analytics', 'creator_content_export', 'research_report_export', 'openmind_ai_assistant'
  ]::text[]) as expanded(entitlement_key) order by entitlement_key
), updated_at = now()
where service_key = 'greenhaven_premium'
  and provider = 'pi_subscription_v1'
  and provider_service_id = '573'
  and verified_at is not null
  and status in ('active', 'trialing')
  and (current_period_end > now() or (status = 'trialing' and trial_end > now()));

comment on column public.premium_service_subscriptions.entitlement_keys is
  'Server-verified additive Premium service capabilities. Membership tier privileges are resolved independently.';
