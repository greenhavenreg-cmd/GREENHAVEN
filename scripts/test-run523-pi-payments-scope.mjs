import assert from "node:assert/strict"
const m = await import("../lib/pi-runtime.ts")
assert.equal(m.piScopesCoverPayments(null), false)
assert.equal(m.piScopesCoverPayments(undefined), false)
assert.equal(m.piScopesCoverPayments([]), false)
// The wallet-consent authenticate (wallet_address only) must NOT count as payment permission.
assert.equal(m.piScopesCoverPayments(["wallet_address"]), false)
assert.equal(m.piScopesCoverPayments(["username", "payments"]), true)
assert.equal(m.piScopesCoverPayments(["username", "payments", "wallet_address"]), true)
assert.equal(m.getPiAuthenticatedScopes(), null)
console.log("RUN523 payments scope tests passed")
