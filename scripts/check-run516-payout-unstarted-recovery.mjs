#!/usr/bin/env node
/** RUN516: a first payout attempt that failed before Pi was asked to create a payment must be retryable, never silently released. */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const route = readFileSync("app/api/economy/earnings/withdrawals/execute/route.ts", "utf8")
const sql = readFileSync("supabase/migrations/20261128120001_run516_pi_earnings_end_execution_unstarted.sql", "utf8")
const sheet = readFileSync("components/ghc/pi-withdraw-sheet.tsx", "utf8")
const flagOff = route.indexOf("providerUntouched=false")
const create = route.indexOf("sdk.createPayment")
const checks = [
  ["route tracks providerUntouched and clears it before createPayment", flagOff > 0 && flagOff < create && /let providerUntouched=!hasAmbiguousPriorAttempt&&!begin\.providerPaymentId/.test(route)],
  ["pre-provider failure returns PI_EARNINGS_PROVIDER_NOT_REACHED with reservationRetained", /PI_EARNINGS_PROVIDER_NOT_REACHED[\s\S]{0,200}reservationRetained:!refunded/.test(route)],
  ["post-create failures stay uncertain", /return reply\(\{ok:false,error:"PI_EARNINGS_EXECUTION_UNCERTAIN"/.test(route)],
  ["no return statement inside finally (would override the response)", !/\breturn\b/.test(route.slice(route.indexOf("} finally {")).replace(/\/\/.*$/gm, ""))],
  ["ambiguous prior attempts are still locked for operator reconciliation", /PI_UNCERTAIN_REQUEST_REQUIRES_OPERATOR_RECONCILIATION/.test(route)],
  ["SQL only resets without provider evidence on the first attempt", /provider_payment_id IS NULL AND v\.provider_txid IS NULL/.test(sql) && /execution_attempts,0\) <= 1/.test(sql)],
  ["SQL requires both the request lease and the shared lane lease", (sql.match(/EXECUTION_LEASE_LOST/g) || []).length >= 2],
  ["SQL never releases or credits the reservation", !/gh_earnings_release_reserve|status\s*=\s*'released'/.test(sql.replace(/--.*$/gm, ""))],
  ["SQL is service_role only", /REVOKE ALL ON FUNCTION public\.gh_pi_earnings_payout_end_execution_unstarted/.test(sql) && /TO service_role/.test(sql)],
  ["sheet explains a not-reached failure with its reference code", /PI_EARNINGS_PROVIDER_NOT_REACHED/.test(sheet)],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN516 payout recovery: ${checks.length}/${checks.length} passed`)
{
  const m = readFileSync("supabase/migrations/20261128150001_run517_preserve_first_payout_failure_code.sql", "utf8")
  assert.ok(/v\.failure_code <> 'PI_UNCERTAIN_REQUEST_REQUIRES_OPERATOR_RECONCILIATION'/.test(m) && /TO service_role/.test(m) && /EXECUTION_LEASE_LOST/.test(m), "RUN517 keeps the first failure code and stays service_role only")
  console.log("PASS RUN517 keeps the first failure code and stays service_role only")
}
