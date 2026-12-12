#!/usr/bin/env node
/** RUN605: verify Vercel Hobby Cron compatibility and five-minute external worker scheduling. */
import fs from 'node:fs'
import assert from 'node:assert/strict'

const config = JSON.parse(fs.readFileSync('vercel.json', 'utf8'))
const worker = fs.readFileSync('app/api/internal/matching/outbox-worker/route.ts', 'utf8')
const workflow = fs.readFileSync('.github/workflows/matching-outbox-worker.yml', 'utf8')
const crons = Array.isArray(config.crons) ? config.crons : []
const expectedFinancialCron = { path: '/api/economy/maintenance/release-stale-holds', schedule: '17 3 * * *' }
const checks = [
  ['only the existing daily financial maintenance Cron remains', crons.length === 1 && crons[0]?.path === expectedFinancialCron.path && crons[0]?.schedule === expectedFinancialCron.schedule],
  ['daily stale-hold maintenance remains scheduled exactly once', crons.filter((cron) => cron.path === expectedFinancialCron.path && cron.schedule === expectedFinancialCron.schedule).length === 1],
  ['matching outbox worker is not registered as a Vercel Cron or Schedule', !crons.some((cron) => cron.path === '/api/internal/matching/outbox-worker') && !config.schedules?.['matching-outbox-worker']],
  ['GitHub Actions runs the matching worker on the preserved five-minute cadence', workflow.includes('cron: "*/5 * * * *"')],
  ['scheduled worker requires CRON_SECRET and Vercel Preview protection bypass', workflow.includes('secrets.CRON_SECRET') && workflow.includes('secrets.VERCEL_PROTECTION_BYPASS') && workflow.includes('x-vercel-protection-bypass')],
  ['worker route retains timing-safe CRON_SECRET authorization', /CRON_SECRET/.test(worker) && /timingSafeEqual/.test(worker)],
  ['GitHub workflow invokes the canonical internal worker using GET', workflow.includes('--request GET') && workflow.includes('/api/internal/matching/outbox-worker')],
  ['GitHub workflow pins requests to the verified Testnet Preview alias', workflow.includes('greenhaven-testnet-git-testnet-greenhavenreg-5659.vercel.app')],
]
for (const [name, pass] of checks) { console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`); assert.ok(pass, name) }
console.log(`RUN605 scheduler compatibility: ${checks.length}/${checks.length} passed.`)
