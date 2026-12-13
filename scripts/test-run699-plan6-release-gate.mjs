#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { evaluateReleaseGate } from './lib/run699-release-gate.mjs'
const base = JSON.parse(readFileSync('config/release-plan-status.json', 'utf8'))
const checks = []
const check = (name, ok) => { checks.push(Boolean(ok)); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`) }
const blocked = evaluateReleaseGate(base)
check('current known plan state blocks final packaging', !blocked.allowed && blocked.errors.some((x) => x.includes('Plan 1 is IN_PROGRESS')) && !blocked.errors.some((x) => x.includes('Plan 2 is')) && blocked.errors.some((x) => x.includes('Plan 3 is PARTIALLY_IMPLEMENTED')) && blocked.errors.some((x) => x.includes('Plan 5 is IN_PROGRESS')))
const closed = structuredClone(base)
closed.releaseTrain = 'RUN700' // valid synthetic fixture for the gate's required train
closed.plans = closed.plans.map((plan) => plan.number <= 5 ? { ...plan, status: 'CLOSED', closureEvidence: [`verified-evidence-plan-${plan.number}`], blockers: [] } : plan)
closed.status = 'RELEASE_READY'
closed.plans = closed.plans.map((plan) => plan.number === 6 ? { ...plan, status: 'READY_TO_PACKAGE' } : plan)
check('all five plans closed with evidence and Plan 6 ready status opens release gate', evaluateReleaseGate(closed).allowed)
const missingEvidence = structuredClone(closed)
missingEvidence.plans[2].closureEvidence = []
check('closed plan without evidence remains blocked', !evaluateReleaseGate(missingEvidence).allowed)
const openBlocker = structuredClone(closed)
openBlocker.plans[1].blockers = ['unresolved migration discrepancy']
check('any residual blocker prevents release', !evaluateReleaseGate(openBlocker).allowed)
const wrongOrder = structuredClone(closed)
wrongOrder.releasePolicy.requiredClosedPlans = [1, 2, 3, 5, 4]
check('altered prerequisite order is rejected', !evaluateReleaseGate(wrongOrder).allowed)
const mainnetEnabled = structuredClone(closed)
mainnetEnabled.releasePolicy.mainnetApproval = 'APPROVED'
check('Mainnet approval cannot be smuggled into Testnet package gate', !evaluateReleaseGate(mainnetEnabled).allowed)
const migration = structuredClone(closed)
migration.releasePolicy.databaseMigrationsApplied = true
check('packaging cannot apply or claim migrations', !evaluateReleaseGate(migration).allowed)
const deployment = structuredClone(closed)
deployment.releasePolicy.deploymentPerformed = true
check('packaging cannot deploy', !evaluateReleaseGate(deployment).allowed)
const push = structuredClone(closed)
push.releasePolicy.githubPushOrMergePerformed = true
check('packaging cannot push or merge', !evaluateReleaseGate(push).allowed)
const missingPlan = structuredClone(closed)
missingPlan.plans = missingPlan.plans.filter((p) => p.number !== 4)
check('missing prerequisite record blocks release', !evaluateReleaseGate(missingPlan).allowed)
const wrongTrain = structuredClone(closed)
wrongTrain.releaseTrain = 'RUN701'
check('unexpected release train is rejected', !evaluateReleaseGate(wrongTrain).allowed)
const wrongVersion = structuredClone(closed)
wrongVersion.packageVersion = 'latest'
check('unversioned package is rejected', !evaluateReleaseGate(wrongVersion).allowed)
const duplicate = structuredClone(closed)
duplicate.plans.push({ ...duplicate.plans[0] })
check('duplicate plan records are rejected', !evaluateReleaseGate(duplicate).allowed)
const wrongRootStatus = structuredClone(closed)
wrongRootStatus.status = 'RELEASE_BLOCKED'
check('stale top-level release status is rejected', !evaluateReleaseGate(wrongRootStatus).allowed)
const failed = checks.filter((ok) => !ok).length
console.log(`\nRUN699 Plan 6 release gate regression: ${checks.length - failed}/${checks.length} passed`)
if (failed) process.exit(1)
