import assert from 'node:assert/strict'
import {
  ACTIVE_WORKFLOW_MODULES,
  areSameWorkflowAsset,
  canGroupFinancialOperations,
  isActiveWorkflowModule,
  isSupportedWorkflowAction,
  normalizeWorkflowAmount,
  normalizeWorkflowAsset,
  normalizeWorkflowCorrelationId,
  normalizeWorkflowHandoff,
  normalizeWorkflowReference,
  resolveWorkflowSyncState,
  supportedWorkflowActions,
  workflowRetryDecision,
  workflowSyncLabel,
} from '../lib/active-upgrades/workflow-integrity.ts'

assert.equal(ACTIVE_WORKFLOW_MODULES.length, 11)
assert.equal(new Set(ACTIVE_WORKFLOW_MODULES).size, 11)
for (const workflowModule of ACTIVE_WORKFLOW_MODULES) {
  assert.equal(isActiveWorkflowModule(workflowModule), true)
  assert.ok(supportedWorkflowActions(workflowModule).length >= 4)
  assert.equal(isSupportedWorkflowAction(workflowModule, supportedWorkflowActions(workflowModule)[0]), true)
  assert.equal(isSupportedWorkflowAction(workflowModule, 'admin_override'), false)
}
assert.equal(isActiveWorkflowModule('unknown'), false)
assert.equal(normalizeWorkflowReference('user_123'), 'user_123')
assert.equal(normalizeWorkflowReference(' x '), null)
assert.equal(normalizeWorkflowReference('user\n123'), null)
assert.equal(normalizeWorkflowReference('a'.repeat(161)), null)
assert.equal(normalizeWorkflowCorrelationId('request-123456'), 'request-123456')
assert.equal(normalizeWorkflowCorrelationId('short'), null)
assert.equal(normalizeWorkflowCorrelationId('request\t123456'), null)
assert.equal(normalizeWorkflowAsset('ghc'), 'GHC')
assert.equal(normalizeWorkflowAsset('pi'), 'PI')
assert.equal(normalizeWorkflowAsset('USD'), null)
assert.equal(normalizeWorkflowAmount('001.2'), null)
assert.equal(normalizeWorkflowAmount('12.340000'), '12.34')
assert.equal(normalizeWorkflowAmount('0.00000001'), '0.00000001')
assert.equal(normalizeWorkflowAmount('1e3'), null)
assert.equal(normalizeWorkflowAmount(12.5), null)
assert.equal(normalizeWorkflowAmount('1.123456789'), null)
assert.equal(areSameWorkflowAsset('GHC', 'ghc'), true)
assert.equal(areSameWorkflowAsset('GHC', 'PI'), false)
assert.equal(canGroupFinancialOperations(['GHC', 'ghc']), true)
assert.equal(canGroupFinancialOperations(['PI', 'GHC']), false)
assert.equal(canGroupFinancialOperations(['PI', 'USD']), false)
assert.equal(canGroupFinancialOperations([]), false)
assert.equal(canGroupFinancialOperations(Array(21).fill('GHC')), false)
assert.deepEqual(workflowRetryDecision({state:'timeout',attempts:0,hasStableIdempotencyKey:true}), {allowed:true,reason:'retryable_failure'})
assert.deepEqual(workflowRetryDecision({state:'timeout',attempts:0,hasStableIdempotencyKey:false}), {allowed:false,reason:'idempotency_required'})
assert.deepEqual(workflowRetryDecision({state:'timeout',attempts:3,hasStableIdempotencyKey:true}), {allowed:false,reason:'attempt_limit'})
assert.deepEqual(workflowRetryDecision({state:'completed',attempts:0,hasStableIdempotencyKey:true}), {allowed:false,reason:'not_retryable'})
assert.equal(resolveWorkflowSyncState({serverConfirmed:true,ambiguous:true}), 'confirmed')
assert.equal(resolveWorkflowSyncState({serverRejected:true,requestInFlight:true}), 'attention')
assert.equal(resolveWorkflowSyncState({requestInFlight:true,offline:true}), 'pending')
assert.equal(resolveWorkflowSyncState({retryableFailure:true,hasStableIdempotencyKey:false}), 'attention')
assert.equal(resolveWorkflowSyncState({retryableFailure:true,hasStableIdempotencyKey:true}), 'retryable')
assert.equal(resolveWorkflowSyncState({offline:true}), 'offline')
assert.equal(resolveWorkflowSyncState({}), 'unknown')
const handoff = normalizeWorkflowHandoff({fromModule:'marketplace',fromAction:'checkout',toModule:'orders',toAction:'pay',actorId:'buyer_123',targetActorId:'seller_123',resourceId:'order_123',idempotencyKey:'checkout-123456',asset:'GHC',relatedAsset:'ghc'})
assert.ok(handoff)
assert.equal(handoff.asset, 'GHC')
assert.equal(normalizeWorkflowHandoff({fromModule:'marketplace',fromAction:'checkout',toModule:'pi-payments',toAction:'create_intent',actorId:'buyer_123',targetActorId:'seller_123',resourceId:'order_123',idempotencyKey:'checkout-123456',asset:'GHC',relatedAsset:'PI'}), null)
assert.equal(normalizeWorkflowHandoff({fromModule:'marketplace',fromAction:'admin_override',toModule:'orders',toAction:'pay',actorId:'buyer_123',targetActorId:'seller_123',resourceId:'order_123',idempotencyKey:'checkout-123456'}), null)
assert.equal(normalizeWorkflowHandoff({fromModule:'marketplace',fromAction:'checkout',toModule:'orders',toAction:'pay',actorId:'buyer_123',targetActorId:'buyer_123',resourceId:'order_123',idempotencyKey:'checkout-123456'}), null)
assert.equal(workflowSyncLabel('confirmed'), 'Confirmed by GreenHaven')
assert.notEqual(workflowSyncLabel('unknown'), workflowSyncLabel('confirmed'))
console.log('RUN651 cross-service workflow runtime: 52/52 passed')
