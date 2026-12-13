#!/usr/bin/env node
/** RUN699 Plan 6: release package gate. Never permits packaging while Plans 1–5 are open. */
import { readFileSync } from 'node:fs'
import { evaluateReleaseGate } from './lib/run699-release-gate.mjs'
const status = JSON.parse(readFileSync('config/release-plan-status.json', 'utf8'))
const result = evaluateReleaseGate(status)
console.log(`RUN699 Plan 6 release gate: ${result.allowed ? 'OPEN' : 'BLOCKED'}`)
for (const error of result.errors) console.log(`BLOCK ${error}`)
if (!result.allowed) {
  console.log('PASS release packaging is correctly held until Plans 1–5 close.')
} else {
  console.log('PASS Plans 1–5 are closed with evidence; final release packaging may proceed.')
}
