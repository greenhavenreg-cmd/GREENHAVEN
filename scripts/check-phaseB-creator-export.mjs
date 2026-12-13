#!/usr/bin/env node
import { readFileSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const route = read('app/api/social/creator/pro-export/route.ts')
const catalog = read('lib/premium-service-catalog.ts')
const migration = read('supabase/migrations/20261205120000_phaseB_creator_research_premium_entitlements.sql')
const ui = read('components/ghc/creator-tools-screen.tsx')
const checks = [
  ['Creator export entitlement is catalogued', catalog.includes('creator_content_export')],
  ['Export requires authenticated user', route.includes('resolveAuthenticatedUser')],
  ['Export has durable fail-closed rate limiting', route.includes('checkDurableRateLimit') && route.includes('onUnavailable: "deny"')],
  ['Export requires server-resolved Premium entitlement', route.includes('hasPremiumServiceEntitlement(auth.userId, "creator_content_export")')],
  ['Export reads only authenticated owner posts', route.includes('listCreatorPosts(auth.userId, 100)')],
  ['Export is bounded to 100 records', route.includes('listCreatorPosts(auth.userId, 100)')],
  ['Export omits private messages, viewer identities and wallet data', route.includes('includesPrivateMessages: false') && route.includes('includesViewerIdentities: false') && route.includes('includesWalletData: false')],
  ['CSV formula injection is neutralized', route.includes("/^[\\s\\u0000-\\u001f]*[=+\\-@]/") && route.includes("replace(/\"/g")],
  ['CSV values are quoted', route.includes('csvCell(String(row[key] ?? ""))')],
  ['JSON export has no-store headers', route.includes('Cache-Control') && route.includes('format") === "json"')],
  ['Existing active verified service 573 rows gain export entitlement', migration.includes("'creator_content_export'") && migration.includes("provider_service_id = '573'") && migration.includes('verified_at is not null')],
  ['Creator UI exposes export action', ui.includes('/api/social/creator/pro-export')],
]
let failed = 0
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++ }
console.log(`Phase B Creator export checks: ${checks.length - failed}/${checks.length}`)
if (failed) process.exit(1)
