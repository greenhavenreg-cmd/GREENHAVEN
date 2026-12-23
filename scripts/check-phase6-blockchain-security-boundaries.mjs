import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

const read = (path) => readFile(new URL(path, import.meta.url), "utf8")
const [rpc, events, escrow, governance, subscription] = await Promise.all([
  read("../lib/server/pi-testnet/rpc-adapter.ts"),
  read("../lib/server/pi-testnet/event-reconciliation.ts"),
  read("../lib/server/marketplace/escrow-workflow.ts"),
  read("../lib/server/governance-integrity/experiment.ts"),
  read("../lib/server/pi-testnet/subscription-verification.ts"),
])

assert.match(rpc, /https:\/\/rpc\.testnet\.minepi\.com/)
assert.match(rpc, /network: "Pi Testnet"/)
assert.match(rpc, /PI_TESTNET_RPC_NETWORK_MISMATCH/)
assert.match(rpc, /AbortSignal\.timeout\(REQUEST_TIMEOUT_MS\)/)
assert.match(rpc, /typeof tx\.txHash === "string"/)
assert.doesNotMatch(rpc, /tx\.txHash \|\| expectedHash/)
assert.doesNotMatch(rpc, /rpc\.mainnet|Pi Mainnet|PI_MAINNET/i)
assert.match(events, /never grants an entitlement or settles an order/)
assert.match(events, /pi-testnet:/)
assert.match(escrow, /NOT custody, a smart contract, or a ledger/)
assert.match(escrow, /AWAITING_SEPARATE_AUTHORIZED_SETTLEMENT/)
assert.doesNotMatch(escrow, /transferPi|sendPayment|walletSeed|privateKey/i)
assert.match(governance, /mayAffectFinancialEligibility: false/)
assert.match(governance, /JSON\.stringify\(\[vote\.proposalId, vote\.voterId\]\)/)
assert.match(subscription, /PI_TESTNET_PREMIUM_SERVICE = "631"/)
assert.doesNotMatch(subscription, /PI_MAINNET|Pi Mainnet|mainnet/i)
console.log("Phase 6 blockchain Testnet isolation and settlement-boundary checks passed.")
