import assert from "node:assert/strict"
const m = await import("../lib/server/identity/wallet-authorization.ts")
const epoch = Date.parse("2026-12-01T00:00:00Z")
// Unset or blank: nobody is forced.
assert.equal(m.payoutConsentEpochMs(""), null)
assert.equal(m.payoutConsentEpochMs(undefined), null)
assert.equal(m.isPayoutConsentCurrent("2026-01-01T00:00:00Z", null), true)
// Garbage is ignored (logged), never treated as an epoch.
assert.equal(m.payoutConsentEpochMs("not-a-date"), null)
// Valid epoch.
assert.equal(m.payoutConsentEpochMs("2026-12-01T00:00:00Z"), epoch)
// Older proof must re-authorize; proof at or after the epoch is current; missing proof is not current.
assert.equal(m.isPayoutConsentCurrent("2026-11-29T03:26:00Z", epoch), false)
assert.equal(m.isPayoutConsentCurrent("2026-12-01T00:00:00Z", epoch), true)
assert.equal(m.isPayoutConsentCurrent("2026-12-02T08:00:00Z", epoch), true)
assert.equal(m.isPayoutConsentCurrent(null, epoch), false)
assert.equal(m.isPayoutConsentCurrent("garbage", epoch), false)
assert.equal(m.PAYOUT_CONSENT_REFRESH_REQUIRED, "PAYOUT_CONSENT_REFRESH_REQUIRED")
console.log("RUN522 consent epoch tests passed")
