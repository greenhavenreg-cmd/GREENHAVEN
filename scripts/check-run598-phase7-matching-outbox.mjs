import fs from 'node:fs'
import assert from 'node:assert/strict'
const migration = fs.readFileSync('supabase/migrations/20261203220000_run598_phase7_matching_transactional_outbox.sql','utf8')
const route = fs.readFileSync('app/api/matching/signal/route.ts','utf8')
const worker = fs.readFileSync('app/api/internal/matching/outbox-worker/route.ts','utf8')
const config = JSON.parse(fs.readFileSync('vercel.json','utf8'))
const scheduler = fs.readFileSync('supabase/ops/testnet_matching_outbox_cron.sql','utf8')
const checks = [
  ['outbox table is private', /CREATE TABLE IF NOT EXISTS public\.gh_domain_outbox/i.test(migration) && /ENABLE ROW LEVEL SECURITY/i.test(migration) && /REVOKE ALL ON public\.gh_domain_outbox FROM PUBLIC, anon, authenticated/i.test(migration)],
  ['enqueue is idempotent and transaction-local', /CREATE OR REPLACE FUNCTION public\.gh_outbox_enqueue/i.test(migration) && /ON CONFLICT \(idempotency_key\) DO NOTHING/i.test(migration)],
  ['claim uses row locking', /FOR UPDATE SKIP LOCKED/i.test(migration)],
  ['matching write and event enqueue share RPC transaction', /CREATE OR REPLACE FUNCTION public\.ghc_match_signal_upsert/i.test(migration) && /gh_outbox_enqueue\(/.test(migration)],
  ['pair advisory lock and bilateral block guard retained', /pg_advisory_xact_lock/.test(migration) && /RELATIONSHIP_BLOCKED/.test(migration)],
  ['client route no longer emits notification after write', !/emitSocialNotification|gh_social_notification_create/.test(route) && /notificationQueued: signal === "like" \|\| signal === "superlike"/.test(route)],
  ['worker validates cron secret with timing-safe comparison', /CRON_SECRET/.test(worker) && /timingSafeEqual/.test(worker)],
  ['worker retries failures through outbox transport', /runOutboxBatch/.test(worker) && /MATCH_STATE_UNAVAILABLE/.test(worker)],
  ['worker revalidates current signal and bilateral blocks before delivery', /const \[current, reverse, blocks\] = await Promise\.all/.test(worker) && /blocks\.data\.length > 0/.test(worker) && /current\.data\[0\]/.test(worker)],
  ['worker queries the canonical public.ghc_user_blocks table from Testnet schema', worker.includes('ghc_user_blocks?or=') && !worker.includes('gh_user_blocks?or=')],
  ['outbox idempotency distinguishes signal transitions', /matching\.signal:'\|\|p_from_user_id\|\|':'\|\|p_to_user_id\|\|':'\|\|p_signal/.test(migration)],
  ['mutual match notifies both participants', /recipientUserId: targetUserId/.test(worker) && /recipientUserId: actorUserId/.test(worker)],
  ['matching outbox uses the five-minute Supabase Cron schedule', scheduler.includes('cron.schedule(') && scheduler.includes("'*/5 * * * *'") && scheduler.includes('net.http_get')],
  ['Supabase Cron loads both request secrets from Vault and targets the protected Testnet Preview', scheduler.includes('vault.decrypted_secrets') && scheduler.includes('gh_testnet_matching_outbox_cron_secret') && scheduler.includes('gh_testnet_vercel_preview_bypass') && scheduler.includes('x-vercel-protection-bypass') && scheduler.includes('/api/internal/matching/outbox-worker')],
  ['matching worker is not registered in Vercel Cron or Schedules', !config.schedules?.['matching-outbox-worker'] && !config.crons?.some(x => x.path === '/api/internal/matching/outbox-worker')],
]
for (const [name, pass] of checks) { console.log((pass ? 'PASS ' : 'FAIL ') + name); assert.ok(pass, name) }
console.log('RUN598: ' + checks.length + '/' + checks.length + ' passed')
