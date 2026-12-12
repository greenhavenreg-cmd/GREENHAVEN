import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (path) => fs.readFileSync(path, 'utf8')
const helper = read('lib/active-upgrades/workflow-integrity.ts')
const checkoutGroups = read('app/api/marketplace/checkout-groups/route.ts')
const packageJson = JSON.parse(read('package.json'))
const modules = [
  ['community','features/communities/index.ts'],
  ['gh-chat','features/messaging/index.ts'],
  ['connections','features/connections/index.ts'],
  ['matches','features/matching/index.ts'],
  ['marketplace','features/marketplace/index.ts'],
  ['orders','features/orders/index.ts'],
  ['wallet','features/wallet/index.ts'],
  ['ghc','features/ghc/index.ts'],
  ['pi-payments','features/pi-payments/index.ts'],
  ['rewards','features/rewards/index.ts'],
  ['membership','features/membership/index.ts'],
]
const checks = [
  ['package version advanced for RUN656', packageJson.version === JSON.parse(read('config/release-parity.json')).productVersion],
  ['canonical eleven active workflow modules', /ACTIVE_WORKFLOW_MODULES = \[/.test(helper) && modules.every(([id]) => helper.includes(`"${id}"`))],
  ['module action allowlists are explicit', /const MODULE_ACTIONS: Record<ActiveWorkflowModule, readonly string\[]>/.test(helper)],
  ['workflow references are bounded and control-safe', /SAFE_REFERENCE/.test(helper) && /normalizeWorkflowReference/.test(helper)],
  ['correlation keys are bounded and validated', /SAFE_CORRELATION/.test(helper) && /normalizeWorkflowCorrelationId/.test(helper)],
  ['financial assets are limited to GHC and PI', /type WorkflowAsset = "GHC" \| "PI"/.test(helper)],
  ['decimal values remain strings and reject exponent notation', /typeof value !== "string"/.test(helper) && /DECIMAL/.test(helper)],
  ['financial grouping forbids mixed assets', /canGroupFinancialOperations/.test(helper) && /asset === normalized\[0\]/.test(helper)],
  ['retry requires stable idempotency and bounded attempts', /workflowRetryDecision/.test(helper) && /idempotency_required/.test(helper) && /attempt_limit/.test(helper)],
  ['server-confirmed evidence takes precedence', /serverConfirmed === true\) return "confirmed"/.test(helper)],
  ['ambiguous or rejected evidence is never shown as success', /serverRejected === true \|\| input\.ambiguous === true/.test(helper)],
  ['cross-module handoff validates both module actions', /normalizeWorkflowHandoff/.test(helper) && /isSupportedWorkflowAction\(fromModule, fromAction\)/.test(helper) && /isSupportedWorkflowAction\(toModule, toAction\)/.test(helper)],
  ['handoff rejects self-target and malformed principal/resource/key', /actorId === targetActorId/.test(helper) && /!resourceId/.test(helper) && /!idempotencyKey/.test(helper)],
  ['handoff preserves same-asset boundary', /relatedAsset !== undefined && !areSameWorkflowAsset/.test(helper)],
  ['sync labels distinguish confirmation from unknown', /Confirmed by GreenHaven/.test(helper) && /Status unavailable/.test(helper)],
  ['checkout recovery uses shared asset and idempotency validation', /normalizeWorkflowAsset/.test(checkoutGroups) && /normalizeWorkflowCorrelationId/.test(checkoutGroups)],
  ['checkout recovery validates canonical order references', /orderIds\.some\(\s*\(\s*(\w+)\s*\)\s*=>\s*!normalizeWorkflowReference\(\s*\1\s*\)\s*\)/.test(checkoutGroups)],
  ['runtime test is registered in prebuild and pretypecheck', packageJson.scripts['prebuild:checks'].includes('test-run651-cross-service-workflow.mjs') && packageJson.scripts.pretypecheck.includes('test-run651-cross-service-workflow.mjs')],
  ['runtime test is registered in static verification', packageJson.scripts['verify:static'].includes('check-run651-cross-service-workflow.mjs')],
  ['all eleven feature entrypoints export shared workflow contracts', modules.every(([, path]) => read(path).includes('@/lib/active-upgrades/workflow-integrity'))],
]
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`)
  assert.ok(ok, name)
}
console.log(`RUN651 cross-service integration: ${checks.length}/${checks.length} passed`)
