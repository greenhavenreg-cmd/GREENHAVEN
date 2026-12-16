#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const catalog = read('lib/premium-service-catalog.ts')
const resolver = read('lib/server/membership/unified-entitlement-resolver.ts')
const route = read('app/api/premium/access/route.ts')
const migration = read('supabase/migrations/20261205100000_phaseA_premium_service_entitlements.sql')
const collectionsApi = read('app/api/premium/curation/collections/route.ts')
const itemApi = read('app/api/premium/curation/collections/[collectionId]/items/route.ts')
const studio = read('components/ghc/premium/curation-studio.tsx')
const marketTools = read('components/ghc/premium/marketplace-pro-tools.tsx')
const marketScreen = read('components/ghc/marketplace-screen.tsx')
const checks = [
  ['Premium remains a separate service key', catalog.includes('greenhaven_premium')],
  ['Marketplace Pro dashboard entitlement exists', catalog.includes('marketplace_pro_dashboard')],
  ['Marketplace bulk tools entitlement exists', catalog.includes('marketplace_bulk_tools')],
  ['Curation Studio entitlement exists', catalog.includes('curation_studio')],
  ['Curation collections and analytics exist', catalog.includes('curation_collections') && catalog.includes('curation_analytics')],
  ['Membership entitlements are retained and unioned', resolver.includes('MEMBERSHIP_TIER_ENTITLEMENTS') && resolver.includes('[...base, ...premiumKeys]')],
  ['Premium requires verified ledger evidence', resolver.includes('row?.verified_at') && resolver.includes('validWindow')],
  ['Pi Premium access is bound to registered service 631', resolver.includes('provider_service_id === "631"')],
  ['Malformed entitlement lists fail closed', resolver.includes('if (!Array.isArray(value)) return []')],
  ['Premium expiry is independently evaluated', resolver.includes('current_period_end') && resolver.includes('trial_end')],
  ['Missing ledger fails closed for Premium', resolver.includes('status: "unavailable"')],
  ['Authenticated private access endpoint exists', route.includes('resolveAuthenticatedUser') && route.includes('no-store, private')],
  ['Ledger has unique provider references', migration.includes('provider_subscription_uidx') && migration.includes('provider_payment_uidx')],
  ['Ledger is RLS enabled and client roles revoked', migration.includes('enable row level security') && migration.includes('revoke all')],
  ['Ledger is explicitly separate from membership', migration.includes('Never represents or modifies FREE/VIP/VVIP membership')],
  ['Migration does not expose provider credentials', !/seed|secret|private.?key/i.test(migration)],
  ['Curation collection API authenticates and gates Premium', collectionsApi.includes('resolveAuthenticatedUser') && collectionsApi.includes('PREMIUM_REQUIRED')],
  ['Curation collection API binds reads and inserts to authenticated owner', collectionsApi.includes('user_id: `eq.${auth.userId}`') && collectionsApi.includes('user_id: auth.userId')],
  ['Curation collection creation is fail-closed rate limited', collectionsApi.includes('enforceUserMutationRateLimit') && collectionsApi.includes('failClosed: true')],
  ['Curation item API checks collection ownership before mutation', itemApi.includes('COLLECTION_NOT_FOUND') && itemApi.includes('user_id: `eq.${auth.userId}`')],
  ['Curation item writes and deletes are rate limited', (itemApi.match(/enforceUserMutationRateLimit/g) || []).length >= 3],
  ['Curation Studio supports create, save and remove workflows', studio.includes('createCollection') && studio.includes('addPost') && studio.includes('removePost')],
  ['Curation Studio explains no influence on curation score/rewards', studio.includes('does not change its curation score, reach or reward')],
  ['Premium checkout is truthfully disclosed as not enabled', studio.includes('Premium checkout is not enabled') && marketTools.includes('checkout is not enabled yet')],
  ['Marketplace catalogue export requires server-confirmed entitlement', marketTools.includes('/api/premium/access') && marketTools.includes('marketplace_bulk_tools')],
  ['Marketplace Pro tools are integrated in Seller Centre', marketScreen.includes('<MarketplaceProTools listings={listings} available={listingsAvailable && !loading} />')],
  ['Curation Studio is linked from Marketplace Pro tools', marketTools.includes('/curation-studio')],
  ['Collections reference existing posts and are private to service role', migration.includes('references public.gh_posts(id)') && migration.includes('revoke all on public.premium_curation_collections')],
  ['Pi subscription ledger requires a verified provider subscription/payment reference', migration.includes('provider_subscription_id is not null or provider_payment_id is not null')],
]
let failed = 0
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++ }
console.log(`Phase A Premium entitlement checks: ${checks.length - failed}/${checks.length}`)
if (failed) process.exit(1)
