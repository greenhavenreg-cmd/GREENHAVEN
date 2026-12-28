#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { dirname, resolve, join } from 'node:path'
const script = resolve(dirname(fileURLToPath(import.meta.url)), 'check-run697-production-env-purity.mjs')
const vercelGuard = resolve(dirname(fileURLToPath(import.meta.url)), 'vercel-ignore-mainnet-production.mjs')
const cases = [
  ['clean Mainnet production profile passes', { VERCEL_ENV: 'production', GHC_ENV: 'production', PI_NETWORK: 'mainnet', PI_ENV: 'production', NEXT_PUBLIC_PI_SANDBOX: 'false', PI_A2U_MAINNET_APPROVED: '0' }, 0],
  ['stale active Testnet A2U flag blocks production', { VERCEL_ENV: 'production', GHC_ENV: 'production', PI_NETWORK: 'mainnet', PI_A2U_TESTNET_ONLY: 'true' }, 1],
  ['Testnet unlock blocks production', { GHC_ENV: 'production', GHC_TESTNET_UNLOCK: '1' }, 1],
  ['public Testnet unlock blocks production', { VERCEL_ENV: 'production', NEXT_PUBLIC_GHC_TESTNET_UNLOCK: 'true' }, 1],
  ['Testnet network selection blocks production', { VERCEL_ENV: 'production', PI_NETWORK: 'testnet' }, 1],
  ['sandbox mode blocks production', { GHC_ENV: 'production', PI_ENV: 'sandbox', NEXT_PUBLIC_PI_SANDBOX: 'true' }, 1],
  ['numeric Testnet-only A2U flag blocks production', { VERCEL_ENV: 'production', PI_A2U_TESTNET_ONLY: '1' }, 1],
  ['public Testnet network selection blocks production', { VERCEL_ENV: 'production', NEXT_PUBLIC_PI_NETWORK: 'testnet' }, 1],
  ['Mainnet A2U enable flag blocks unapproved production execution', { VERCEL_ENV: 'production', PI_NETWORK: 'mainnet', PI_A2U_ENABLED: 'true' }, 1],
  ['Mainnet payout request flag blocks unapproved production requests', { VERCEL_ENV: 'production', PI_EARNINGS_PAYOUT_REQUESTS_ENABLED: 'true' }, 1],
  ['Mainnet payout execution flag blocks unapproved production execution', { VERCEL_ENV: 'production', PI_EARNINGS_PAYOUT_EXECUTION_ENABLED: 'true' }, 1],
  ['Mainnet unattended payout flag blocks production', { VERCEL_ENV: 'production', PI_EARNINGS_AUTO_EXECUTE: 'true' }, 1],
  ['Mainnet payout adapters flag blocks production', { VERCEL_ENV: 'production', PI_EARNINGS_ADAPTERS_ENABLED: '1' }, 1],
  ['Mainnet wallet approval flag blocks unapproved production', { VERCEL_ENV: 'production', PI_A2U_OUTGOING_WALLET_APPROVED: 'true' }, 1],
  ['Mainnet A2U approval flag blocks unapproved production', { VERCEL_ENV: 'production', PI_A2U_MAINNET_APPROVED: '1' }, 1],
  ['GHC withdrawal rail blocks production', { VERCEL_ENV: 'production', GHC_WITHDRAWALS_ENABLED: 'true' }, 1],
  ['GHC seller payout rail blocks production', { VERCEL_ENV: 'production', GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED: 'true' }, 1],
  ['Paystack transfer rail blocks production', { VERCEL_ENV: 'production', PAYSTACK_TRANSFERS_ENABLED: 'true' }, 1],
  ['Paystack live approval blocks production', { VERCEL_ENV: 'production', PAYSTACK_LIVE_TRANSFERS_APPROVED: 'true' }, 1],
  ['inactive Testnet flags do not block production', { VERCEL_ENV: 'production', GHC_ENV: 'production', PI_NETWORK: 'mainnet', PI_A2U_TESTNET_ONLY: 'false', GHC_TESTNET_UNLOCK: '0', NEXT_PUBLIC_GHC_TESTNET_UNLOCK: 'false' }, 0],
  ['Testnet Preview is not mistaken for production', { VERCEL_ENV: 'preview', GHC_ENV: 'testnet', PI_NETWORK: 'testnet', PI_A2U_TESTNET_ONLY: 'true', GHC_TESTNET_UNLOCK: '1' }, 0],
  ['local development is not mistaken for production', { NODE_ENV: 'development', PI_NETWORK: 'testnet', PI_A2U_TESTNET_ONLY: 'true' }, 0],
]
let failed = 0
for (const [name, values, expected] of cases) {
  const result = spawnSync(process.execPath, [script], { env: { PATH: process.env.PATH, ...values }, encoding: 'utf8' })
  const ok = result.status === expected
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`)
  if (!ok) {
    failed += 1
    if (result.stdout) process.stdout.write(result.stdout)
    if (result.stderr) process.stderr.write(result.stderr)
    console.error(`Expected exit ${expected}; received ${result.status}`)
  }
}
console.log(`RUN697 production environment purity: ${cases.length - failed}/${cases.length} passed`)
if (failed) process.exit(1)


const tempRoot = mkdtempSync(join(tmpdir(), 'greenhaven-vercel-guard-'))
try {
  mkdirSync(join(tempRoot, 'config'), { recursive: true })
  const contractPath = join(tempRoot, 'config', 'mainnet-release-contract.json')
  const guardCases = [
    ['missing Git branch metadata fails closed', null, 'preview', false, 0],
    ['empty Git branch metadata fails closed', '', 'preview', false, 0],
    ['missing Vercel environment metadata fails closed', 'testnet', null, false, 0],
    ['Mainnet production is skipped without explicit approval', 'main', 'production', false, 0],
    ['Mainnet production builds only after explicit approval', 'main', 'production', true, 1],
    ['Mainnet preview deployment remains blocked', 'main', 'preview', true, 0],
    ['Testnet preview branch remains buildable', 'testnet', 'preview', false, 1],
    ['pull-request preview branch remains buildable', 'fix/preview-branch', 'preview', false, 1],
    ['Testnet branch cannot target production', 'testnet', 'production', false, 0],
    ['feature branch cannot target production', 'fix/preview-branch', 'production', false, 0],
    ['non-preview development deployment fails closed', 'fix/preview-branch', 'development', false, 0],
  ]
  let guardFailed = 0
  for (const [name, branch, vercelEnv, approved, expected] of guardCases) {
    writeFileSync(contractPath, JSON.stringify({ productionDeployments: approved }))
    const env = { PATH: process.env.PATH }
    if (branch === null) delete env.VERCEL_GIT_COMMIT_REF
    else env.VERCEL_GIT_COMMIT_REF = branch
    if (vercelEnv === null) delete env.VERCEL_ENV
    else env.VERCEL_ENV = vercelEnv
    const result = spawnSync(process.execPath, [vercelGuard], { cwd: tempRoot, env, encoding: 'utf8' })
    const ok = result.status === expected
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`)
    if (!ok) {
      guardFailed += 1
      if (result.stdout) process.stdout.write(result.stdout)
      if (result.stderr) process.stderr.write(result.stderr)
      console.error(`Expected exit ${expected}; received ${result.status}`)
    }
  }
  console.log(`Vercel deployment guard: ${guardCases.length - guardFailed}/${guardCases.length} passed`)
  if (guardFailed) process.exitCode = 1
} finally {
  rmSync(tempRoot, { recursive: true, force: true })
}
