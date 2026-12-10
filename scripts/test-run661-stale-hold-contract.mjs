#!/usr/bin/env node
import assert from "node:assert/strict"
import { boundedString, isJsonRecord, jsonRecordArray, safeAtomicInteger } from "../lib/server/economy/stale-hold-contract.ts"

assert.equal(isJsonRecord(null), false)
assert.equal(isJsonRecord([]), false)
assert.equal(isJsonRecord({ ok: true }), true)
assert.deepEqual(jsonRecordArray([{ id: "a" }, null, [], "bad", { id: "b" }]), [{ id: "a" }, { id: "b" }])
assert.deepEqual(jsonRecordArray({ id: "not-an-array" }), [])
assert.equal(boundedString("  request-1  "), "request-1")
assert.equal(boundedString(""), null)
assert.equal(boundedString("x".repeat(129), 128), null)
assert.equal(boundedString(42), null)
assert.equal(safeAtomicInteger("123456789"), 123456789)
assert.equal(safeAtomicInteger("9007199254740991"), Number.MAX_SAFE_INTEGER)
assert.equal(safeAtomicInteger(0), 0)
assert.equal(safeAtomicInteger("-1"), undefined)
assert.equal(safeAtomicInteger("1.5"), undefined)
assert.equal(safeAtomicInteger("1e6"), undefined)
assert.equal(safeAtomicInteger("9007199254740992"), undefined)
assert.equal(safeAtomicInteger(Number.NaN), undefined)
assert.equal(safeAtomicInteger({}), undefined)
console.log("RUN661 stale-hold contract runtime tests: PASS (untrusted RPC shapes, bounded identifiers, exact atomic amounts)")
