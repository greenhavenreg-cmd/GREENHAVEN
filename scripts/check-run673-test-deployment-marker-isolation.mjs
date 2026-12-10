#!/usr/bin/env node
/**
 * RUN673 — runtime regressions that force NODE_ENV=test to exercise in-memory
 * adapters must also clear inherited deployment markers. Vercel Production builds
 * export VERCEL_ENV=production, and production code correctly fails closed
 * (e.g. SESSION_DURABILITY_UNAVAILABLE) when it sees that marker without a
 * durable database. This guard keeps the test harness isolated; it does not
 * touch or relax any production safeguard.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = dirname(fileURLToPath(import.meta.url))
const forcesTest = /process\.env\.NODE_ENV\s*=\s*['"]test['"]/
const offenders = []
let scanned = 0
for (const name of readdirSync(dir)) {
  if (!/^test-.*\.mjs$/.test(name)) continue
  const src = readFileSync(join(dir, name), 'utf8')
  if (!forcesTest.test(src)) continue
  scanned += 1
  for (const marker of ['VERCEL_ENV', 'GHC_ENV']) {
    if (!new RegExp(`delete\\s+process\\.env\\.${marker}\\b`).test(src)) offenders.push(`${name}: does not clear ${marker}`)
  }
}

const run440 = readFileSync(join(dir, 'test-run440-session-rotation.mjs'), 'utf8')
if (!/delete\s+process\.env\.VERCEL_ENV/.test(run440)) offenders.push('test-run440-session-rotation.mjs: RUN673 isolation missing')

const store = readFileSync(join(dir, '..', 'lib/server/identity/session-store.ts'), 'utf8')
if (!/VERCEL_ENV === "production"/.test(store) || !/SESSION_DURABILITY_UNAVAILABLE/.test(store)) {
  offenders.push('session-store.ts: production durability fail-closed guard must remain')
}

if (offenders.length) {
  console.error('RUN673 test deployment-marker isolation FAILED:')
  for (const o of offenders) console.error(' - ' + o)
  process.exit(1)
}
console.log(`RUN673 test deployment-marker isolation: ${scanned} NODE_ENV=test runtime tests isolated; production fail-closed guard intact`)
