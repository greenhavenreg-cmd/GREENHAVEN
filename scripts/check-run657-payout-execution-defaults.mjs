#!/usr/bin/env node
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const read = (path) => readFileSync(path, "utf8")
const unlock = read("lib/server/economy/testnet-unlock.ts")
const processRoute = read("app/api/economy/earnings/withdrawals/process/route.ts")
const requestRoute = read("app/api/economy/earnings/withdrawals/route.ts")
const profile = read("config/testnet.env.example")
const payments = read("config/testnet-payments.env.example")
const safeDefaults = read(".env.example")
const checks = [
  ["payout request, execution and auto-execution flags are explicitly fail-closed by default", ["PI_EARNINGS_PAYOUT_REQUESTS_ENABLED", "PI_EARNINGS_PAYOUT_EXECUTION_ENABLED", "PI_EARNINGS_AUTO_EXECUTE"].every((flag) => unlock.includes(`"${flag}"`)) && /FAIL_CLOSED_TESTNET_OPERATOR_FLAGS/.test(unlock)],
  ["explicit false operator values override Testnet defaults", /if \(configured !== undefined\) return configured/.test(unlock)],
  ["manual process endpoint requires execution approval but not auto-execution", /testnetOperatorFlag\("PI_EARNINGS_PAYOUT_EXECUTION_ENABLED"\)/.test(processRoute) && !/testnetOperatorFlag\("PI_EARNINGS_AUTO_EXECUTE"\)/.test(processRoute)],
  ["execute worker independently requires the execution flag", /PI_EARNINGS_PAYOUT_EXECUTION_ENABLED/.test(read("app/api/economy/earnings/withdrawals/execute/route.ts"))],
  ["request endpoint preflights complete settlement readiness before reserving user value", /a2uTestnetGate\(resolvePiSandbox\(\),\s*\["PI_A2U_ENABLED",\s*"PI_A2U_TESTNET_ONLY",\s*"PI_EARNINGS_PAYOUT_REQUESTS_ENABLED",\s*"PI_EARNINGS_PAYOUT_EXECUTION_ENABLED"\]\)/.test(requestRoute) && /if \(!gate\.open\)/.test(requestRoute) && requestRoute.indexOf("if (!gate.open)") < requestRoute.indexOf("const result = await createPiEarningsPayoutRequest")],
  ["Testnet activation profile keeps outbound payout requests and execution disabled", ["PI_A2U_ENABLED=false", "PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=false", "PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=false", "PI_EARNINGS_AUTO_EXECUTE=false"].every((line) => profile.split(/\r?\n/).includes(line))],
  ["generic environment defaults remain fail-closed and Testnet payment profile documents disabled outbound payout policy", ["PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0", "PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0", "PI_EARNINGS_AUTO_EXECUTE=false"].every((line) => safeDefaults.split(/\r?\n/).includes(line)) && /[Oo]utbound Pi app-to-user transfers/.test(payments)],
]
let failed = 0
for (const [name, ok] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`)
  if (!ok) failed += 1
}
console.log(`RUN657 payout execution defaults: ${checks.length - failed}/${checks.length} passed`)
assert.equal(failed, 0)
