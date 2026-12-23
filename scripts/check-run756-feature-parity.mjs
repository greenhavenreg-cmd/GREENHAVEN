#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { resolve, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const file = join(root, 'config', 'feature-parity.json')
const requiredCapabilities = [
  'identity-profiles',
  'social-feed-stories',
  'messaging-presence-calls',
  'communities-governance',
  'marketplace-orders-reviews',
  'media-upload-download',
  'notifications-delivery',
  'pi-payment-workflows',
  'wallet-ledger-transparency',
  'security-privacy-controls',
  'performance-accessibility',
]
const requiredIsolation = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'PI_NETWORK',
  'PI_API_KEY',
  'PAYMENT_PROVIDER_CREDENTIALS',
  'STORAGE_BUCKETS',
  'DATABASE_MIGRATIONS',
]
const requiredRules = [
  'sharedFeatureChangesRequireBothBranches',
  'mainnetProductionMigrationsRequireOwnerApproval',
  'testnetMustNotUseMainnetCredentials',
  'mainnetMustNotUseTestnetCredentials',
  'noBlindBranchMerge',
]
const fail = (message) => {
  console.error('[RUN756 feature parity] FAIL: ' + message)
  process.exit(1)
}

let contract
try {
  contract = JSON.parse(readFileSync(file, 'utf8'))
} catch (error) {
  fail('Cannot read config/feature-parity.json: ' + (error instanceof Error ? error.message : 'invalid JSON'))
}

if (contract.contractVersion !== 1) fail('Unsupported contractVersion.')
if (contract.run !== 'RUN756') fail('Unexpected contract run identifier.')
if (contract.policy !== 'SHARED_FEATURE_PARITY_WITH_ENVIRONMENT_ISOLATION') fail('Unexpected parity policy.')
if (!Array.isArray(contract.sharedCapabilities)) fail('sharedCapabilities must be an array.')

const ids = contract.sharedCapabilities.map((item) => item?.id)
if (new Set(ids).size !== ids.length) fail('Duplicate shared capability IDs.')
for (const id of requiredCapabilities) {
  const item = contract.sharedCapabilities.find((entry) => entry?.id === id)
  if (!item || item.required !== true) fail('Missing required shared capability: ' + id)
}
if (contract.sharedCapabilities.some((item) => item.required !== true)) {
  fail('Every declared shared capability must remain required in both environments.')
}

if (!Array.isArray(contract.isolatedEnvironmentResources)) {
  fail('isolatedEnvironmentResources must be an array.')
}
const isolated = new Set(contract.isolatedEnvironmentResources)
for (const resource of requiredIsolation) {
  if (!isolated.has(resource)) fail('Missing environment-isolation boundary: ' + resource)
}

const rules = contract.releaseRules ?? {}
for (const key of requiredRules) {
  if (rules[key] !== true) fail('Release safety rule must remain enabled: ' + key)
}

console.log('[RUN756 feature parity] PASS: ' + requiredCapabilities.length + ' shared capability domains, ' + requiredIsolation.length + ' isolated resources and ' + requiredRules.length + ' release rules verified.')
