#!/usr/bin/env node
/** RUN605: verify Vercel Cron limits and the external Supabase five-minute worker scheduler. */
import fs from 'node:fs'
import assert from 'node:assert/strict'

const config = JSON.parse(fs.readFileSync('vercel.json', 'utf8'))
const worker = fs.readFileSync('app/api/internal/matching/outbox-worker/route.ts', 'utf8')
const schedulerPath = 'supabase/ops/testnet_matching_outbox_cron.sql'
const scheduler = fs.readFileSync(schedulerPath, 'utf8')
const crons = Array.isArray(config.crons) ? config.crons : []
const expectedFinancialCron = { path: '/api/economy/maintenance/release-stale-holds', schedule: '17 3 * * *' }
const checks = [
  ['only the existing daily financial maintenance Vercel Cron remains', crons.length === 1 && crons[0]?.path === expectedFinancialCron.path && crons[0]?.schedule === expectedFinancialCron.schedule],
  ['daily stale-hold maintenance remains scheduled exactly once', crons.filter((cron) => cron.path === expectedFinancialCron.path && cron.schedule === expectedFinancialCron.schedule).length === 1],
  ['matching outbox worker is not registered in Vercel Cron or Schedules', !crons.some((cron) => cron.path === '/api/internal/matching/outbox-worker') && !config.schedules?.['matching-outbox-worker']],
  ['matching worker is scheduled every five minutes by Supabase Cron', scheduler.includes("'*/5 * * * *'") && scheduler.includes('cron.schedule(') && scheduler.includes('net.http_get')],
  ['Supabase Cron secrets are read from Vault, never embedded in source', scheduler.includes('vault.decrypted_secrets') && scheduler.includes('gh_testnet_matching_outbox_cron_secret') && scheduler.includes('gh_testnet_vercel_preview_bypass')],
  ['Supabase Cron targets the verified Testnet Preview alias and canonical GET worker', scheduler.includes('greenhaven-testnet-git-testnet-greenhavenreg-5659.vercel.app') && scheduler.includes('/api/internal/matching/outbox-worker')],
  ['worker route retains timing-safe CRON_SECRET authorization', /CRON_SECRET/.test(worker) && /timingSafeEqual/.test(worker)],
  ['legacy GitHub Actions scheduler is removed to avoid a second, unconfigured scheduler', !fs.existsSync('.github/workflows/matching-outbox-worker.yml')],
]
for (const [name, pass] of checks) { console.log(`${pass ? 'PASS' : 'FAIL'} ${name}`); assert.ok(pass, name) }
console.log(`RUN605 scheduler compatibility: ${checks.length}/${checks.length} passed.`)
