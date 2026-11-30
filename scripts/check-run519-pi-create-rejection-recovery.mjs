#!/usr/bin/env node
/** RUN519: a definite Pi 4xx rejection at createPayment is recoverable; ambiguous failures stay uncertain. */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const route = readFileSync("app/api/economy/earnings/withdrawals/execute/route.ts", "utf8")
const lib = readFileSync("lib/server/payments/pi-platform-a2u.ts", "utf8")
const sheet = readFileSync("components/ghc/pi-withdraw-sheet.tsx", "utf8")
const fn = lib.slice(lib.indexOf("export function piA2uCreateDefinitelyRejected"))
const checks = [
  ["helper accepts only 400/401/403/404/422 and rejects errors carrying a payment", /status === 400/.test(fn) && /status === 422/.test(fn) && !/5\d\d/.test(fn) && /"payment" in error/.test(fn)],
  ["route limits the rejection path to the CREATE_PAYMENT stage", /providerStage==="CREATE_PAYMENT"&&piA2uCreateDefinitelyRejected\(error\)/.test(route)],
  ["route still returns uncertain for other failures", /return reply\(\{ok:false,error:"PI_EARNINGS_EXECUTION_UNCERTAIN"/.test(route)],
  ["no return statement inside finally", !/\breturn\b/.test(route.slice(route.indexOf("} finally {")).replace(/\/\/.*$/gm, ""))],
  ["sheet explains USER_NOT_FOUND", /USER_NOT_FOUND/.test(sheet)],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN519 create rejection recovery: ${checks.length}/${checks.length} passed`)
