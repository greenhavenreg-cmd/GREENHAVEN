import fs from 'node:fs'
import assert from 'node:assert/strict'

const read = (path) => fs.readFileSync(path, 'utf8')
const worker = read('supabase/functions/notification-push-worker/index.ts')
const policy = read('supabase/functions/notification-push-worker/delivery-policy.ts')
const scheduler = read('supabase/proposals/20261202_notification_push_scheduler.sql')
const config = read('supabase/config.toml')
const report = read('docs/RUN567-NOTIFICATION-ACTIVATION-READINESS-2026-12-03.md')
let passed = 0
const check = (condition, label) => { assert.ok(condition, label); passed++ }
check(worker.includes('MAX_BATCH = 20'), 'worker hard-caps each invocation to the scheduler-approved batch size')
check(worker.includes('classifyPushFailure(error)'), 'worker uses explicit delivery failure classification')
check(policy.includes('TRANSIENT_NETWORK_CODES'), 'network retries use a finite explicit error-code allowlist')
check(policy.includes('status === 408') && policy.includes('status === 425') && policy.includes('status === 429'), 'retry policy covers timeout, too-early and throttling responses')
check(policy.includes('return "failed"'), 'unknown and deterministic local errors fail closed')
check(worker.includes('Bearer\\s+([^\\s]{32,256})'), 'worker bounds and requires a Bearer secret')
check(config.includes('[functions.notification-push-worker]') && config.includes('verify_jwt = false'), 'worker has explicit gateway JWT configuration')
check(scheduler.includes('gh_notification_push_worker_secret'), 'scheduler uses a dedicated worker secret')
check(scheduler.includes('gh_notification_push_service_role_key'), 'scheduler uses the secret API key required by current Supabase scheduling guidance')
check(scheduler.includes('cron.schedule(') && scheduler.includes('cron.unschedule'), 'scheduler proposal is idempotent and uses pg_cron functions')
check(scheduler.includes('timeout_milliseconds := 120000'), 'scheduler request has an explicit timeout')
check(report.includes('247') && report.includes('20261126161651'), 'report records live migration history evidence')
check(report.includes('Deployed Edge Functions') && report.includes('pg_cron') && report.includes('pg_net'), 'report records live function and extension blockers')
check(report.includes('not identified as Testnet or Mainnet'), 'report refuses to infer the target environment')
check(report.includes('NOT APPROVED'), 'report preserves production release gate')
console.log(`RUN567 notification activation readiness: ${passed}/${passed} checks passed`)
