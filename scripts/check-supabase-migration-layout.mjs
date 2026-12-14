#!/usr/bin/env node
import { readFileSync } from 'node:fs'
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
console.log('PASS: migration directories, unique timestamps, environment boundaries and Mainnet hold are structurally valid.')
