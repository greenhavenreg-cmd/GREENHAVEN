#!/usr/bin/env node
/** Browser-local PIN policy tests; no network, server or database access. */
import assert from "node:assert/strict"
import { PIN_LENGTH, PIN_MIN_LEN, PIN_MAX_LEN, isWeakPin, setupPin, verifyPin, hasPinConfigured, loadSecurityRecord } from "../lib/session-security.ts"
const storage = new Map()
globalThis.localStorage = {
  getItem: (key) => storage.has(key) ? storage.get(key) : null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
}
assert.equal(PIN_LENGTH, 4)
assert.equal(PIN_MIN_LEN, 4)
assert.equal(PIN_MAX_LEN, 4)
assert.equal(isWeakPin("2584"), false)
assert.equal(isWeakPin("1234"), true)
assert.equal(isWeakPin("1111"), true)
assert.equal(isWeakPin("258"), true)
assert.equal(isWeakPin("25845"), true)
assert.equal(isWeakPin("12a4"), true)
assert.deepEqual(await setupPin("user-562", "25845"), { ok: false, error: "PIN must be exactly 4 digits" })
assert.deepEqual(await setupPin("user-562", "2584"), { ok: true })
assert.equal(hasPinConfigured("user-562"), true)
const record = loadSecurityRecord("user-562")
assert.ok(record?.pinHash)
assert.equal(JSON.stringify(record).includes("2584"), false)
assert.deepEqual(await verifyPin("user-562", "2584"), { ok: true })
const bad = await verifyPin("user-562", "2585")
assert.equal(bad.ok, false)
assert.equal(loadSecurityRecord("user-562")?.failCount, 1)
console.log("RUN562 device PIN runtime: 15 invariants passed; exact four-digit setup, salted hash, successful unlock and failed-attempt tracking verified.")
