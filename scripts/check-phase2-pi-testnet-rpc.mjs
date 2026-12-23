import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

const rpc = await readFile(new URL("../lib/server/pi-testnet/rpc-adapter.ts", import.meta.url), "utf8")
const reconcile = await readFile(new URL("../lib/server/pi-testnet/event-reconciliation.ts", import.meta.url), "utf8")

assert.match(rpc, /https:\/\/rpc\.testnet\.minepi\.com/)
assert.match(rpc, /network\.passphrase === TESTNET_PASSPHRASE/)
assert.match(rpc, /PI_TESTNET_RPC_NETWORK_MISMATCH/)
assert.match(rpc, /AbortSignal\.timeout/)
assert.match(rpc, /getTransaction/)
assert.match(rpc, /getHealth/)
assert.match(reconcile, /state: "pending"/)
assert.match(reconcile, /state: "verified"/)
assert.match(reconcile, /state: "failed"/)
assert.match(reconcile, /pi-testnet:/)
assert.doesNotMatch(rpc, /rpc\.mainnet|Pi Mainnet|MAINNET_RPC/)
console.log("Phase 2 Testnet RPC/reconciliation static safety checks passed.")
