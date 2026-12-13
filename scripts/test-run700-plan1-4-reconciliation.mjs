#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { evaluateReleaseGate } from './lib/run699-release-gate.mjs'
const base = JSON.parse(readFileSync('config/release-plan-status.json','utf8'))
const checks=[]
const check=(name,ok)=>{checks.push(Boolean(ok));console.log(`${ok?'PASS':'FAIL'} ${name}`)}
check('Plan 2 is the only closed plan in the current evidence register',base.plans.filter(p=>p.status==='CLOSED').map(p=>p.number).join(',')==='2')
check('current six-plan state keeps release packaging blocked',!evaluateReleaseGate(base).allowed)
const allClosed=structuredClone(base);allClosed.plans=allClosed.plans.map(p=>p.number<=5?{...p,status:'CLOSED',closureEvidence:[`evidence-${p.number}`],blockers:[]}:p);allClosed.status='RELEASE_READY';allClosed.plans.find(p=>p.number===6).status='READY_TO_PACKAGE'
check('complete evidence for Plans 1–5 opens gate only when Plan 6 is ready',evaluateReleaseGate(allClosed).allowed)
for(const n of [1,2,3,4,5]){const x=structuredClone(allClosed);x.plans.find(p=>p.number===n).closureEvidence=[];check(`Plan ${n} without closure evidence is rejected`,!evaluateReleaseGate(x).allowed)}
const residual=structuredClone(allClosed);residual.plans.find(p=>p.number===3).blockers=['live environment drift'];check('residual environment blocker prevents packaging',!evaluateReleaseGate(residual).allowed)
const mainnet=structuredClone(allClosed);mainnet.releasePolicy.mainnetApproval='APPROVED';check('Mainnet approval cannot be introduced by Testnet package gate',!evaluateReleaseGate(mainnet).allowed)
const migrated=structuredClone(allClosed);migrated.releasePolicy.databaseMigrationsApplied=true;check('packaging cannot claim migrations were applied',!evaluateReleaseGate(migrated).allowed)
const deployed=structuredClone(allClosed);deployed.releasePolicy.deploymentPerformed=true;check('packaging cannot claim deployment occurred',!evaluateReleaseGate(deployed).allowed)
const pushed=structuredClone(allClosed);pushed.releasePolicy.githubPushOrMergePerformed=true;check('packaging cannot claim push or merge occurred',!evaluateReleaseGate(pushed).allowed)
const failed=checks.filter(x=>!x).length;console.log(`\nRUN700 plan and release gate regression: ${checks.length-failed}/${checks.length} passed`);if(failed)process.exit(1)
