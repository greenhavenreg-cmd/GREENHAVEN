#!/usr/bin/env node
/** RUN520/RUN570: payout refunds are permitted only when no execution attempt could have reached Pi. */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const sql = readFileSync("supabase/migrations/20261129120001_run520_payout_failure_auto_refund.sql", "utf8")
const code = sql.replace(/--.*$/gm, "")
const route = readFileSync("app/api/economy/earnings/withdrawals/execute/route.ts", "utf8")
const cron = readFileSync("app/api/economy/maintenance/release-stale-holds/route.ts", "utf8")
const cancel = readFileSync("app/api/economy/earnings/withdrawals/cancel/route.ts", "utf8")
const sheet = readFileSync("components/ghc/pi-withdraw-sheet.tsx", "utf8")
const stale = code.slice(code.indexOf("gh_pi_earnings_payout_auto_resolve_stale"))
const reviewEnd = stale.indexOf("INTO v_review")
const reviewStart = stale.indexOf("FROM (SELECT q.*", reviewEnd)
const reviewQuery = stale.slice(reviewStart, stale.indexOf(") h;", reviewStart))
const checks = [
  ["immediate refund requires reserved attempt-0, no provider evidence, no execution lease", /v\.status='reserved'/.test(code) && /v\.provider_payment_id IS NULL AND v\.provider_txid IS NULL/.test(code) && /execution_attempts,0\)=0/.test(code) && /v\.execution_lease_token IS NULL/.test(code)],
  ["refund uses the shared idempotent release_reserve reference", (code.match(/'pi_earnings_payout:release:'\|\|/g) || []).length >= 2],
  ["stale auto-release selects only never-started reserved requests", /q\.status='reserved' AND COALESCE\(q\.execution_attempts,0\)=0/.test(stale) && !/q\.status IN \('processing','uncertain'\)/.test(stale.slice(stale.indexOf("FOR r IN"), stale.indexOf("END LOOP;")))],
  ["attempted requests without provider IDs are returned for review, never release", reviewEnd > 0 && /COALESCE\(q\.execution_attempts,0\)>0/.test(reviewQuery) && /needsOperatorReview/.test(stale)],
  ["stale resolver still excludes live leases and provider evidence", /q\.provider_payment_id IS NULL AND q\.provider_txid IS NULL/.test(stale) && /q\.provider_receipt IS NULL AND q\.provider_verified_at IS NULL/.test(stale) && /q\.execution_started_at IS NULL AND q\.execution_lease_token IS NULL/.test(stale) && /q\.execution_lease_expires_at < now\(\)/.test(stale)],
  ["stale SQL has a minimum age and defaults to dry run", /GREATEST\(COALESCE\(p_max_age_hours,6\),2\)/.test(stale) && /p_dry_run boolean DEFAULT true/.test(code)],
  ["both SQL functions are service_role only", /REVOKE ALL ON FUNCTION public\.gh_pi_earnings_payout_release_failed_unstarted[\s\S]*TO service_role/.test(code) && /REVOKE ALL ON FUNCTION public\.gh_pi_earnings_payout_auto_resolve_stale[\s\S]*TO service_role/.test(code)],
  ["SQL grants nothing to anon/authenticated and never writes ledger tables directly", !/GRANT [^;]*TO (anon|authenticated|PUBLIC)/i.test(code) && !/gh_earnings_ledger_entries/.test(code)],
  ["known provider payment ID is retried once with the same idempotent binding", /Binding is idempotent for the same provider ID/.test(route) && (route.match(/gh_pi_earnings_payout_bind_provider_payment/g) || []).length === 2],
  ["post-create and post-bind failures stay uncertain, not released", /providerUntouched=false/.test(route) && /PI_EARNINGS_EXECUTION_UNCERTAIN/.test(route) && /release_failed_unstarted/.test(route)],
  ["cron queues ambiguous no-provider-ID attempts for operator review", /res\.needsOperatorReview/.test(cron) && /STALE_PAYOUT_WITHOUT_PROVIDER_ID_REQUIRES_REVIEW/.test(cron)],
  ["cron releases provider-evidenced requests only on Pi-confirmed cancellation with no txid", /release_verified_failure/.test(cron) && /!txid/.test(cron) && /STALE_PAYOUT_REQUIRES_REVIEW/.test(cron)],
  ["cancel route resolves only the caller's own stale requests", /p_user_id: auth\.userId/.test(cancel)],
  ["sheet tells the user a refunded withdrawal needs a new request", /returned to your available balance/.test(sheet) && /reservationReleased/.test(sheet)],
  ["no return statement inside finally", !/\breturn\b/.test(route.slice(route.indexOf("} finally {")).replace(/\/\/.*$/gm, ""))],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN520/RUN570 payout failure safety: ${checks.length}/${checks.length} passed`)
