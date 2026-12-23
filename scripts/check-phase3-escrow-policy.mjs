import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

const source = await readFile(new URL("../lib/server/marketplace/escrow-workflow.ts", import.meta.url), "utf8")
const docs = await readFile(new URL("../docs/blockchain/PHASE3-TESTNET-ESCROW-DISPUTES.md", import.meta.url), "utf8")
for (const state of ["awaiting_payment", "funds_held", "in_fulfilment", "delivered", "disputed", "release_eligible", "refund_eligible"]) assert.ok(source.includes('"'+state+'"'))
for (const actor of ['"buyer"', '"seller"', '"moderator"', '"system"']) assert.ok(source.includes(actor))
assert.match(source, /paymentIntentId !== current\.paymentIntentId/)
assert.match(source, /command\.paymentId !== current\.paymentId/)
assert.match(source, /command\.txHash\.toLowerCase\(\) !== current\.txHash/)
assert.match(source, /DISPUTE_FREEZE_ACTIVE/)
assert.match(source, /AWAITING_SEPARATE_AUTHORIZED_SETTLEMENT/)
assert.match(docs, /not a deployed smart contract/)
assert.match(docs, /Mainnet code, credentials, contract addresses/)
assert.doesNotMatch(source, /process\.env\.(?:PI_API_KEY|PI_TESTNET_RPC_URL|PI_MAINNET_RPC_URL)/)
console.log("Phase 3 escrow/dispute policy static safety checks passed.")
