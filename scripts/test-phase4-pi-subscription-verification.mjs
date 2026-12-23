import assert from "node:assert/strict"
import { verifyPiTestnetSubscriptionProof, PI_TESTNET_PREMIUM_CONTRACT, PI_TESTNET_PREMIUM_SERVICE } from "../lib/server/pi-testnet/subscription-verification.ts"

const now = Date.parse("2026-12-23T05:00:00.000Z")
const hash = "a".repeat(64)
const wallet = "G" + "A".repeat(55)
const validOperation = {
  type: "invoke_host_function",
  function: "subscribe",
  contract: PI_TESTNET_PREMIUM_CONTRACT,
  args: [{ service_id: PI_TESTNET_PREMIUM_SERVICE }],
}
const base = {
  requestedHash: hash,
  walletAddress: wallet,
  transaction: { hash, successful: true, source_account: wallet, created_at: new Date(now - 60_000).toISOString() },
  operations: [validOperation],
  nowMs: now,
}
assert.deepEqual(verifyPiTestnetSubscriptionProof(base), { ok: true, createdAtMs: now - 60_000 })
assert.equal(verifyPiTestnetSubscriptionProof({ ...base, transaction: { ...base.transaction, hash: "b".repeat(64) } }).ok, false)
assert.equal(verifyPiTestnetSubscriptionProof({ ...base, transaction: { ...base.transaction, successful: false } }).ok, false)
assert.equal(verifyPiTestnetSubscriptionProof({ ...base, transaction: { ...base.transaction, source_account: "G" + "B".repeat(55) } }).ok, false)
assert.equal(verifyPiTestnetSubscriptionProof({ ...base, operations: [{ ...validOperation, function: "unsubscribe" }] }).ok, false)
assert.equal(verifyPiTestnetSubscriptionProof({ ...base, operations: [{ ...validOperation, contract: "G" + "C".repeat(55) }] }).ok, false)
assert.equal(verifyPiTestnetSubscriptionProof({ ...base, operations: [{ ...validOperation, args: [{ service_id: "630" }] }] }).ok, false)
assert.equal(verifyPiTestnetSubscriptionProof({ ...base, transaction: { ...base.transaction, created_at: new Date(now - 16 * 60_000).toISOString() } }).ok, false)
assert.equal(verifyPiTestnetSubscriptionProof({ ...base, requestedHash: "../" + hash }).ok, false)
assert.equal(PI_TESTNET_PREMIUM_SERVICE, "631")
console.log("Phase 4 Pi Testnet subscription proof regression: 10 assertions passed.")
