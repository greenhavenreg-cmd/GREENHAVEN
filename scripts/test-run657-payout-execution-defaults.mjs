import assert from "node:assert/strict"
import { a2uTestnetGate, testnetOperatorFlag } from "../lib/server/economy/testnet-unlock.ts"

const names = [
  "PI_NETWORK", "VERCEL_ENV", "NEXT_PUBLIC_PI_SANDBOX", "PI_ENV",
  "PI_A2U_ENABLED", "PI_A2U_TESTNET_ONLY", "PI_EARNINGS_PAYOUT_REQUESTS_ENABLED",
  "PI_EARNINGS_PAYOUT_EXECUTION_ENABLED", "PI_EARNINGS_AUTO_EXECUTE", "PI_EARNINGS_ADAPTERS_ENABLED",
]
const previous = new Map(names.map((name) => [name, process.env[name]]))
const restore = () => {
  for (const [name, value] of previous) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
}

try {
  process.env.PI_NETWORK = "testnet"
  process.env.VERCEL_ENV = "preview"
  process.env.NEXT_PUBLIC_PI_SANDBOX = "true"
  process.env.PI_ENV = "production"
  for (const name of ["PI_A2U_ENABLED", "PI_A2U_TESTNET_ONLY", "PI_EARNINGS_PAYOUT_REQUESTS_ENABLED", "PI_EARNINGS_PAYOUT_EXECUTION_ENABLED", "PI_EARNINGS_AUTO_EXECUTE", "PI_EARNINGS_ADAPTERS_ENABLED"]) delete process.env[name]

  assert.equal(testnetOperatorFlag("PI_EARNINGS_PAYOUT_REQUESTS_ENABLED"), false, "request intake must default off")
  assert.equal(testnetOperatorFlag("PI_EARNINGS_PAYOUT_EXECUTION_ENABLED"), false, "execution must default off")
  assert.equal(testnetOperatorFlag("PI_EARNINGS_AUTO_EXECUTE"), false, "automatic execution must default off")
  assert.equal(testnetOperatorFlag("PI_A2U_ENABLED"), true, "non-financial A2U Testnet capability keeps its Testnet default")
  assert.equal(a2uTestnetGate(true).open, false, "the full payout gate must remain closed by default")

  process.env.PI_A2U_ENABLED = "true"
  process.env.PI_A2U_TESTNET_ONLY = "true"
  process.env.PI_EARNINGS_PAYOUT_REQUESTS_ENABLED = "true"
  process.env.PI_EARNINGS_ADAPTERS_ENABLED = "true"
  process.env.PI_EARNINGS_PAYOUT_EXECUTION_ENABLED = "false"
  process.env.PI_EARNINGS_AUTO_EXECUTE = "false"
  const held = a2uTestnetGate(true)
  assert.equal(held.open, false, "payout gate remains closed while execution is explicitly disabled")
  assert.ok(held.missing.includes("PI_EARNINGS_PAYOUT_EXECUTION_ENABLED"))
  assert.ok(held.missing.includes("PI_EARNINGS_AUTO_EXECUTE"))

  process.env.PI_EARNINGS_PAYOUT_EXECUTION_ENABLED = "true"
  assert.equal(a2uTestnetGate(true).open, false, "execution approval alone cannot enable auto-execution")
  process.env.PI_EARNINGS_AUTO_EXECUTE = "true"
  assert.equal(a2uTestnetGate(true).open, true, "all explicit Testnet approvals open the complete payout gate")

  process.env.VERCEL_ENV = "production"
  assert.equal(a2uTestnetGate(true).open, false, "Production stays blocked even when every flag is true")
  console.log("RUN657 payout execution runtime tests: PASS (fail-closed defaults, explicit approvals, independent auto-execution gate, Production fence)")
} finally {
  restore()
}
