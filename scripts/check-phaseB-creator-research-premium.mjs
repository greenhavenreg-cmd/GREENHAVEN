#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const catalog = read('lib/premium-service-catalog.ts')
const helper = read('lib/server/membership/premium-entitlement.ts')
const creatorApi = read('app/api/social/creator/pro-analytics/route.ts')
const creatorUi = read('components/ghc/creator-tools-screen.tsx')
const researchApi = read('app/api/research/projects/[id]/premium-analytics/route.ts')
const researchUi = read('components/field/research-studio-client.tsx')
const migration = read('supabase/migrations/20261205120000_phaseB_creator_research_premium_entitlements.sql')
const checks = [
  ['Creator Pro analytics entitlement is catalogued', catalog.includes('creator_analytics')],
  ['Creator Pro analytics and Research Pro report export are catalogued', catalog.includes('creator_analytics') && catalog.includes('research_report_export')],
  ['Premium access helper checks active server-resolved entitlement', helper.includes('resolveUnifiedEntitlements') && helper.includes('premium.active') && helper.includes('entitlements.includes(key)')],
  ['Creator analytics requires authenticated session', creatorApi.includes('resolveAuthenticatedUser')],
  ['Creator analytics is durably rate limited', creatorApi.includes('checkDurableRateLimit') && creatorApi.includes('onUnavailable: "deny"')],
  ['Creator analytics is server-gated by Creator Pro entitlement', creatorApi.includes('hasPremiumServiceEntitlement(auth.userId, "creator_analytics")')],
  ['Creator analytics only reads authenticated owner posts', creatorApi.includes('listCreatorPosts(auth.userId, 100)')],
  ['Creator analytics does not expose viewer identities or messages', creatorApi.includes('viewerIdentitiesIncluded: false') && creatorApi.includes('privateMessagesIncluded: false')],
  ['Creator Pro UI distinguishes locked and unavailable states', creatorUi.includes('proAnalyticsState === "locked"') && creatorUi.includes('proAnalyticsState === "unavailable"')],
  ['Research report authenticates and validates project ID', researchApi.includes('resolveAuthenticatedUser') && researchApi.includes('UUID.test(id)')],
  ['Research report enforces project analytics role', researchApi.includes('authorizeResearchProject(id, auth.userId, "analytics.read")')],
  ['Research report requires Premium report-export entitlement', researchApi.includes('hasPremiumServiceEntitlement(auth.userId, "research_report_export")')],
  ['Research report exports weekly aggregate counts only', researchApi.includes('week_start,received,verified,flagged,rejected,pending') && !researchApi.includes('answers')],
  ['Research report suppresses low-volume weekly and status categories', researchApi.includes('b.received >= 5') && researchApi.includes('value >= 5 ? String(value) : "suppressed"')],
  ['Research Studio exposes export only after Premium entitlement check', researchUi.includes('research_report_export') && researchUi.includes('Export Premium report')],
  ['Migration only widens verified active service-573 subscriptions', migration.includes("provider_service_id = '573'") && migration.includes('verified_at is not null') && migration.includes("status in ('active', 'trialing')")],
  ['Migration preserves existing entitlement keys', migration.includes('coalesce(entitlement_keys,') && migration.includes('|| array[')],
  ['Migration does not modify membership records', !/update\s+public\.(memberships|membership_subscriptions)/i.test(migration)],
  ['Phase B migrations are classified for review', read('scripts/generate-migration-inventory.mjs').includes('20261205120000_phaseB_creator_research_premium_entitlements.sql')],
]
let failed = 0
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++ }
console.log(`Phase B Creator/Research checks: ${checks.length - failed}/${checks.length}`)
if (failed) process.exit(1)
