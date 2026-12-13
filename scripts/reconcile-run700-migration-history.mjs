#!/usr/bin/env node
/** Read-only reconciliation of exported Supabase migration snapshots; never connects or applies SQL. */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { reconcileMigrationHistory } from './lib/run700-migration-reconciler.mjs'
const policy = JSON.parse(readFileSync('config/migration-reconciliation-policy.json', 'utf8'))
const manifest = readFileSync(policy.sourceManifest, 'utf8').trim().split(/\r?\n/).slice(1).map((line) => line.split(',')[0]).filter(Boolean)
const args = process.argv.slice(2)
const pathFor = (name) => { const index = args.indexOf(`--${name}`); return index >= 0 ? args[index + 1] : null }
const snapshots = {}
for (const environment of ['testnet', 'mainnet']) {
  const path = pathFor(environment)
  if (!path) { console.error(`Missing --${environment} <snapshot.json>`); process.exit(2) }
  const snapshot = JSON.parse(readFileSync(resolve(path), 'utf8'))
  if (snapshot.environment !== environment) { console.error(`${environment} snapshot has mismatched environment field`); process.exit(2) }
  snapshots[environment] = reconcileMigrationHistory({
    environment,
    projectRef: snapshot.projectRef,
    expectedProjectRef: policy.environments[environment].projectRef,
    sourceFiles: manifest,
    rows: snapshot.migrations,
    aliases: policy.knownRemoteRecords,
    mainnetOnlyFiles: policy.mainnetOnlyFiles,
  })
}
console.log(JSON.stringify(snapshots, null, 2))
const failed = Object.values(snapshots).some((result) => !result.readyForReview)
if (failed) process.exitCode = 1
