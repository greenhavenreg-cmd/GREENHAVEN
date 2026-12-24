#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inspectMigrationLayout } from './lib/supabase-migration-layout.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const policy = JSON.parse(readFileSync(join(root, 'config/migration-reconciliation-policy.json'), 'utf8'))
const mainnetContract = JSON.parse(readFileSync(join(root, 'config/mainnet-release-contract.json'), 'utf8'))
const result = inspectMigrationLayout({ root, policy, mainnetContract })
console.log(`Supabase migration layout: Testnet=${result.counts.testnet}, Mainnet=${result.counts.mainnet}`)
for (const warning of result.warnings) console.warn(`REVIEW: ${warning}`)
for (const error of result.errors) console.error(`BLOCK: ${error}`)
if (!result.ok) process.exit(1)
const messagingGrantPath = join(root, 'supabase/migrations', '20261224110000_run757_testnet_messaging_message_insert_grant.sql')
if (!existsSync(messagingGrantPath)) {
  console.error('BLOCK: RUN757 Testnet messaging grant migration is missing.')
  process.exit(1)
}
const messagingGrantSql = readFileSync(messagingGrantPath, 'utf8')
if (!messagingGrantSql.includes('GRANT INSERT ON TABLE public.gh_messages TO service_role;') || !messagingGrantSql.includes('gh_messages RLS is not enabled') || !messagingGrantSql.includes('client message INSERT')) {
  console.error('BLOCK: RUN757 must preserve RLS and grant only the server-side message INSERT path.')
  process.exit(1)
}
if (/\\bGRANT\\b[^\\n]*\\bTO\\s+(?:PUBLIC|anon|authenticated)\\b/i.test(messagingGrantSql)) {
  console.error('BLOCK: RUN757 must not grant message writes to client roles.')
  process.exit(1)
}
console.log('PASS: RUN757 Testnet message INSERT is service-role-only and RLS-guarded.')
console.log('PASS: migration directories, unique timestamps, environment boundaries and Mainnet hold are structurally valid.')
