import assert from "node:assert/strict"
const m = await import("../lib/incoming-funds.ts")
const now = 1_800_000_000_000
const row = (o = {}) => ({ id: "n1", eventType: "GHC_RECEIVED", createdAt: now - 1000, metadata: { amount: 250, currency: "GHC", role: "received", counterpartyName: "Ada Lovelace" }, ...o })

// first run seeds history and shows nothing
let p = m.planIncomingFundsMoments([row()], new Set(), now, true)
assert.equal(p.moments.length, 0); assert.deepEqual(p.markSeen, ["n1"])

// a fresh server-recorded GHC receipt shows once
p = m.planIncomingFundsMoments([row()], new Set(), now, false)
assert.equal(p.moments.length, 1)
assert.equal(p.moments[0].kind, "received"); assert.equal(p.moments[0].amountValue, 250); assert.equal(p.moments[0].amountUnit, "GHC")
assert.equal(p.moments[0].detail, "From Ada")
// already-seen ids never repeat
assert.equal(m.planIncomingFundsMoments([row()], new Set(["n1"]), now, false).moments.length, 0)
// sent / other events, bad amounts, unknown currencies, stale items are ignored
for (const bad of [
  row({ eventType: "GHC_SENT", metadata: { amount: 5, currency: "GHC", role: "sent" } }),
  row({ metadata: { amount: -5, currency: "GHC" } }),
  row({ metadata: { amount: "abc", currency: "GHC" } }),
  row({ metadata: { amount: 5, currency: "BTC" } }),
  row({ metadata: { amount: 5, currency: "GHC", role: "sent" } }),
  row({ createdAt: now - 3 * 60 * 60 * 1000 }),
  row({ createdAt: now + 60 * 60 * 1000 }),
  row({ id: "" }),
]) assert.equal(m.planIncomingFundsMoments([bad], new Set(), now, false).moments.length, 0)
// several arrivals combine into one banner per currency
p = m.planIncomingFundsMoments([row({ id: "a" }), row({ id: "b", metadata: { amount: 50, currency: "GHC", role: "received" } }), row({ id: "c", metadata: { amount: 1.5, currency: "PI" } , eventType: "PI_RECEIVED" })], new Set(), now, false)
assert.equal(p.moments.length, 2)
const ghc = p.moments.find((x) => x.amountUnit === "GHC"); assert.equal(ghc.amountValue, 300); assert.equal(ghc.eyebrow, "2 transfers received")
const pi = p.moments.find((x) => x.amountUnit === "\u03c0"); assert.equal(pi.amountValue, 1.5); assert.equal(pi.amountDecimals, 4)
console.log("RUN524 incoming funds tests passed")
