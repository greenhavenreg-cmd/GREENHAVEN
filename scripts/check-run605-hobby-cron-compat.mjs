#!/usr/bin/env node
/** RUN605: verify legacy Cron plan compatibility and the Vercel Schedules Preview worker. */
import fs from 'node:fs'
import assert from 'node:assert/strict'

const config = JSON.parse(fs.readFileSync('vercel.json', 'utf8'))
const worker = fs.readFileSync('app/api/internal/matching/outbox-worker/route.ts', 'utf8')
const crons = Array.isArray(config.crons) ? config.crons : []
const matchingSchedule = config.schedules?.['matching-outbox-worker']
const workflowPath = '.github/workflows/matching-outbox-worker.yml'
const expectedFinancialCron = { path: '/api/economy/maintenance/release-stale-holds', schedule: '17 3 * * *' }
const checks = [
  ['only the existing daily financial maintenance Cron remains', crons.length === 1 && crons[0]?.path === expectedFinancialCron.path && crons[0]?.schedule === expectedFinancialCron.schedule],
  ['daily stale-hold maintenance remains scheduled exactly once', crons.filter((cron) => cron.path === expectedFinancialCron.path && cron.schedule === expectedFinancialCron.schedule).length === 1],
  ['matching outbox worker is not registered as legacy Vercel Cron', !crons.some((cron) => cron.path === '/api/internal/matching/outbox-worker')],
  ['matching worker is registered as a five-minute Vercel Schedule', matchingSchedule?.schedule === '*/5 * * * *' && matchingSchedule?.path === '/api/internal/matching/outbox-worker' && matchingSchedule?.requestMethod === 'GET'],
  ['Preview schedule is independent of GitHub Actions secrets and SSO bypass', !fs.existsSync(workflowPath)],
  ['worker route retains timing-safe CRON_SECRET authorization', /CRON_SECRET/.test(worker) && /timingSafeEqual/.test(worker)],
  ['Vercel Schedule targets the canonical internal worker route', matchingSchedule?.path === '/api/internal/matching/outbox-worker'],
  ['worker remains GET-compatible for Vercel Schedule invocations', /export async function GET\(request: Request\)/.test(worker)],
]
for (const [name, pass] of checks) { console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`); assert.ok(pass, name) }
console.log(`RUN605 Vercel scheduler compatibility: ${checks.length}/${checks.length} passed.`)
