#!/usr/bin/env node
import assert from "node:assert/strict"
import { normalizeTransferErrorCode } from "../lib/domains/economy-transfer-contract.ts"

const valid = [
  "INSUFFICIENT_BALANCE", "INVALID_AMOUNT", "INVALID_RECIPIENT", "GREENHAVEN_ID_REQUIRED",
  "SELF_TRANSFER", "BLOCKED_USER", "ACCOUNT_RESTRICTED", "TRANSFER_LIMIT_EXCEEDED",
  "REQUEST_LIMIT_EXCEEDED", "DUPLICATE_TRANSACTION", "AUTH_REQUIRED", "SERVER_UNAVAILABLE",
  "TRANSFER_FAILED", "REQUEST_NOT_FOUND", "REQUEST_CLOSED", "NETWORK_TIMEOUT", "HYDRATION_FAILED",
]
for (const code of valid) assert.equal(normalizeTransferErrorCode(code), code, `preserves ${code}`)
assert.equal(normalizeTransferErrorCode("request_not_authorized"), "AUTH_REQUIRED")
assert.equal(normalizeTransferErrorCode("NOT_AUTHORIZED"), "AUTH_REQUIRED")
assert.equal(normalizeTransferErrorCode("  insufficient_balance "), "INSUFFICIENT_BALANCE")
for (const value of [null, undefined, 42, {}, "", "SQLSTATE_42501", "DROP_TABLE", "REQUEST_NOT_FOUND;--"]) {
  assert.equal(normalizeTransferErrorCode(value), "TRANSFER_FAILED", `rejects ${String(value)}`)
}
console.log("RUN660 transfer error normalization runtime tests: PASS (allowlist, aliases, unknown-code fallback)")
