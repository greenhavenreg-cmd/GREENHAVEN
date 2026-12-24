#!/usr/bin/env node
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inspectMigrationLayout } from './lib/supabase-migration-layout.mjs'

const temp = mkdtempSync(join(tmpdir(), 'greenhaven-migration-layout-'))
const policy = {
  environments: { testnet: { projectRef: 'jhlsjnmfpakvibuuoygx' }, mainnet: { projectRef: 'zvxymzwahfafeuyxvpzz' } },
  mainnetOnlyFiles: ['20261211220000_run684_mainnet_atomic_pi_marketplace.sql'],
  testnetOnlyFiles: ['20261224110000_run757_testnet_messaging_message_insert_grant.sql'],
}
const contract = { migrationPolicy: { automaticApply: false, run684Status: 'REVIEW_REQUIRED_NOT_APPROVED' } }
const write = (dir, name, content = 'select 1;') => { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, name), content) }
const run = () => inspectMigrationLayout({ root: temp, policy, mainnetContract: contract })
try {
  write(join(temp, 'supabase'), 'config.toml', '[functions.notification-push-worker]\nverify_jwt = false\n')
  write(join(temp, 'supabase/migrations'), '20261212170000_run701.sql')
  write(join(temp, 'supabase/migrations'), policy.testnetOnlyFiles[0])
  write(join(temp, 'supabase/migrations-mainnet'), policy.mainnetOnlyFiles[0])
  assert.equal(run().ok, true, 'valid isolated migration layout')

  write(join(temp, 'supabase/migrations'), '20261212170000_duplicate.sql')
  assert.equal(run().ok, false, 'duplicate timestamps are blocked')
  rmSync(join(temp, 'supabase/migrations/20261212170000_duplicate.sql'))

  write(join(temp, 'supabase/migrations'), policy.mainnetOnlyFiles[0])
  assert.equal(run().ok, false, 'Mainnet-only migration in Testnet path is blocked')
  rmSync(join(temp, 'supabase/migrations', policy.mainnetOnlyFiles[0]))

  contract.migrationPolicy.automaticApply = true
  assert.equal(run().ok, false, 'Mainnet automatic application is blocked')
  contract.migrationPolicy.automaticApply = false

  write(join(temp, 'supabase/migrations-mainnet'), '20261212180000_unclassified.sql')
  assert.equal(run().ok, false, 'unclassified Mainnet migration is blocked')
  console.log('PASS: Supabase migration layout regression 5/5')
} finally {
  rmSync(temp, { recursive: true, force: true })
}
