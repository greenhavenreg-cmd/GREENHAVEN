import assert from "node:assert/strict"
const m = await import("../lib/server/payments/pi-platform-a2u.ts")
const axiosLike = (status, data) => Object.assign(new Error("Request failed"), { code: "ERR_BAD_REQUEST", response: { status, data } })
// Provider reason is surfaced when Pi supplies one.
assert.equal(m.piA2uErrorDiagnostic(axiosLike(400, { error: "user_not_found", error_message: "free text must never be kept" }), "CREATE_PAYMENT"), "PI_CREATE_PAYMENT_HTTP_400_USER_NOT_FOUND")
// Without a provider reason the previous behaviour is unchanged.
assert.equal(m.piA2uErrorDiagnostic(axiosLike(400, {}), "CREATE_PAYMENT"), "PI_CREATE_PAYMENT_ERR_BAD_REQUEST")
assert.equal(m.piA2uErrorDiagnostic(axiosLike(400, "<html>"), "CREATE_PAYMENT"), "PI_CREATE_PAYMENT_ERR_BAD_REQUEST")
// Free text / oversize reasons are dropped, never echoed.
assert.equal(m.piA2uErrorProviderReason(axiosLike(400, { error: "x".repeat(80) })), undefined)
assert.equal(m.piA2uErrorProviderReason(axiosLike(400, { error_message: "secret memo" })), undefined)
// Recovery classification is unchanged by the richer diagnostic.
assert.equal(m.piA2uCreateDefinitelyRejected(axiosLike(400, { error: "user_not_found" })), true)
assert.equal(m.piA2uCreateDefinitelyRejected(axiosLike(500, { error: "oops" })), false)
console.log("RUN521 provider reason tests passed")
