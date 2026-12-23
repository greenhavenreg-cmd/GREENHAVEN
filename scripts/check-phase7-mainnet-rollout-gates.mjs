#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(path, 'utf8')
const registry = JSON.parse(read('config/mainnet-feature-rollout.json'))
const contract = JSON.parse(read('config/mainnet-release-contract.json'))
const release = JSON.parse(read('release/mainnet/release-contract.json'))
const plan = JSON.parse(read('supabase/MAINNET-MIGRATION-PLAN-RUN684.json'))
const mainnetEnv = read('config/mainnet.env.example')
const releaseEnv = read('release/mainnet/.env.example')
const planStatus = JSON.parse(read('config/release-plan-status.json'))

assert.equal(registry.environment, 'mainnet')
assert.equal(registry.rolloutMode, 'FEATURE_BY_FEATURE_MANUAL_APPROVAL')
assert.equal(registry.automaticPromotion, false)
assert.equal(registry.automaticMigrationApplication, false)
assert.equal(registry.automaticFinancialActivation, false)
assert.equal(contract.profile, 'mainnet')
assert.equal(contract.piNetwork, 'mainnet')
assert.equal(contract.piSdkSandbox, false)
assert.equal(contract.mainnetRestrictions.automaticMigrationApplication, false)
assert.equal(registry.features.length, 6)
assert.equal(new Set(registry.features.map((feature) => feature.id)).size, registry.features.length)
assert.ok(registry.features.every((feature) => feature.status.startsWith('HOLD') || feature.status.startsWith('DISABLED')))
assert.ok(registry.features.every((feature) => feature.requires.includes('owner_feature_approval')))
assert.ok(registry.features.find((feature) => feature.id === 'outgoing_payouts_and_withdrawals').status.startsWith('DISABLED'))
assert.ok(registry.globalBlockers.some((item) => item.includes('127 unmatched')))
assert.equal(release.migrationPolicy.liveHistoryRowsObserved, 138)
assert.equal(release.migrationPolicy.unmatchedLiveHistoryRows, 127)
assert.equal(plan.observedLiveHistory.unmatchedRows, 127)
assert.equal(plan.automaticApply, false)
assert.equal(plan.productionMigrationExecution, 'BLOCKED_PENDING_OWNER_APPROVAL_AND_REHEARSAL')
assert.equal(planStatus.releasePolicy.mainnetApproval, 'NOT_APPROVED')
assert.equal(planStatus.releasePolicy.databaseMigrationsApplied, false)
assert.equal(planStatus.releasePolicy.deploymentPerformed, false)
assert.equal(mainnetEnv, releaseEnv)
for (const key of [
  'PI_A2U_MAINNET_APPROVED=0',
  'PI_A2U_OUTGOING_WALLET_APPROVED=0',
  'PI_A2U_ENABLED=0',
  'PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0',
  'PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0',
  'GHC_WITHDRAWALS_ENABLED=false',
  'GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED=false',
  'PAYSTACK_TRANSFERS_ENABLED=false',
  'PAYSTACK_LIVE_TRANSFERS_APPROVED=false',
]) assert.ok(mainnetEnv.split(/\r?\n/).includes(key), key)
assert.ok(!/^(PI_A2U_TESTNET_ONLY|GHC_TESTNET_UNLOCK|NEXT_PUBLIC_GHC_TESTNET_UNLOCK)=/m.test(mainnetEnv))
assert.ok(!/testnet|sandbox/i.test(registry.environment + ' ' + contract.piNetwork))
assert.ok(!/secret|private_seed|service_role_key/i.test(JSON.stringify(registry)))
console.log('PASS Phase 7 Mainnet rollout registry is explicit, feature-scoped and manual-only.')
console.log('PASS every candidate feature remains held pending its named independent evidence and owner approval.')
console.log('PASS migration blocker, Testnet isolation and all Mainnet financial fail-closed controls are enforced.')
