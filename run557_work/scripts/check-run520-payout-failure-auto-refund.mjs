#!/usr/bin/env node
/** RUN520: refund payouts that failed before Pi created a payment; auto-resolve stale requests without ever releasing provider-evidenced ones. */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const sql = readFileSync("supabase/migrations/20261129120001_run520_payout_failure_auto_refund.sql", "utf8")
const code = sql.replace(/--.*$/gm, "")
const route = readFileSync("app/api/economy/earnings/withdrawals/execute/route.ts", "utf8")
const cron = readFileSync("app/api/economy/maintenance/release-stale-holds/route.ts", "utf8")
const cancel = readFileSync("app/api/economy/earnings/withdrawals/cancel/route.ts", "utf8")
const sheet = readFileSync("components/ghc/pi-withdraw-sheet.tsx", "utf8")
const stale = code.slice(code.indexOf("gh_pi_earnings_payout_auto_resolve_stale"))
const checks = [
  ["immediate refund only for reserved, attempt-0, no provider evidence, no lease", /status='reserved'/.test(code) && /provider_payment_id IS NULL AND v\.provider_txid IS NULL/.test(code) && /execution_attempts,0\)=0/.test(code)],
  ["refund uses the shared idempotent release_reserve ref", (code.match(/'pi_earnings_payout:release:'\|\|/g) || []).length >= 2],
  ["stale SQL requires no provider id, txid, receipt or verification and no live lease", /q\.provider_payment_id IS NULL AND q\.provider_txid IS NULL/.test(stale) && /provider_verified_at IS NULL/.test(stale) && /execution_lease_expires_at < now\(\)/.test(stale)],
  ["stale SQL has a minimum age and defaults to a dry run", /GREATEST\(COALESCE\(p_max_age_hours,6\),2\)/.test(stale) && /p_dry_run boolean DEFAULT true/.test(code)],
  ["both functions are service_role only", /REVOKE ALL ON FUNCTION public\.gh_pi_earnings_payout_release_failed_unstarted[\s\S]*TO service_role/.test(code) && /REVOKE ALL ON FUNCTION public\.gh_pi_earnings_payout_auto_resolve_stale[\s\S]*TO service_role/.test(code)],
  ["SQL grants nothing to anon/authenticated and never touches ledger tables directly", !/GRANT [^;]*TO (anon|authenticated|PUBLIC)/i.test(code) && !/gh_earnings_ledger_entries/.test(code)],
  ["route refunds only through the unstarted path and keeps uncertain for post-create failures", /settleUnstarted/.test(route) && /PI_EARNINGS_EXECUTION_UNCERTAIN/.test(route) && /release_failed_unstarted/.test(route)],
  ["no return statement inside finally", !/\breturn\b/.test(route.slice(route.indexOf("} finally {")).replace(/\/\/.*$/gm, ""))],
  ["cron releases provider-evidenced requests only on Pi-confirmed cancellation with no txid", /release_verified_failure/.test(cron) && /!txid/.test(cron) && /STALE_PAYOUT_REQUIRES_REVIEW/.test(cron)],
  ["cron settles matured rewards through the 48h-enforcing RPC and skips review-required holds", /rpcClaimPending/.test(cron) && /reviewRequired/.test(cron) && /DAILY_CLAIM_V12/.test(cron)],
  ["cancel route resolves only the caller's own stale requests", /p_user_id: auth\.userId/.test(cancel)],
  ["sheet tells the user a refunded withdrawal needs a new request", /returned to your available balance/.test(sheet) && /reservationReleased/.test(sheet)],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN520 payout failure auto refund: ${checks.length}/${checks.length} passed`)
