#!/usr/bin/env node
/** RUN605: prevent Vercel Hobby from rejecting deployments due to sub-daily Vercel Cron schedules. */
import fs from 'node:fs'
import assert from 'node:assert/strict'

const config = JSON.parse(fs.readFileSync('vercel.json', 'utf8'))
const workflowPath = '.github/workflows/matching-outbox-worker.yml'
const workflow = fs.readFileSync(workflowPath, 'utf8')
const crons = Array.isArray(config.crons) ? config.crons : []
const checks = [
  ['no Vercel Cron runs more than once per day', crons.every((cron) => {
    const fields = String(cron.schedule || '').trim().split(/\s+/)
    return fields.length === 5 && /^\d+$/.test(fields[0]) && /^\d+$/.test(fields[1]) && !fields[0].includes(',') && !fields[1].includes(',')
  })],
  ['daily stale-hold maintenance remains scheduled', crons.some((cron) => cron.path === '/api/economy/maintenance/release-stale-holds' && cron.schedule === '17 3 * * *')],
  ['matching outbox worker is not registered as Vercel Cron', !crons.some((cron) => cron.path === '/api/internal/matching/outbox-worker')],
  ['GitHub Actions runs matching worker every five minutes', /cron: "\*\/5 \* \* \* \*"/.test(workflow)],
  ['GitHub scheduler calls the protected matching worker route', /api\/internal\/matching\/outbox-worker/.test(workflow) && /Authorization: Bearer/.test(workflow)],
  ['GitHub scheduler supplies Vercel SSO protection bypass', /secrets\.VERCEL_PROTECTION_BYPASS/.test(workflow) && /x-vercel-protection-bypass/.test(workflow)],
  ['GitHub scheduler reads CRON_SECRET from Actions secrets', /secrets\.CRON_SECRET/.test(workflow)],
  ['worker endpoint retains timing-safe CRON_SECRET authorization', /CRON_SECRET/.test(fs.readFileSync('app/api/internal/matching/outbox-worker/route.ts', 'utf8')) && /timingSafeEqual/.test(fs.readFileSync('app/api/internal/matching/outbox-worker/route.ts', 'utf8'))],
]
for (const [name, pass] of checks) { console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`); assert.ok(pass, name) }
console.log(`RUN605 Hobby Cron compatibility: ${checks.length}/${checks.length} passed.`)
