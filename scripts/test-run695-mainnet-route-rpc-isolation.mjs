#!/usr/bin/env node
/** RUN695: execute real route handlers with isolated dependency fixtures and prove forbidden RPCs are never invoked. */
import assert from "node:assert/strict"
import { calls, reset } from "./fixtures/run695/state.mjs"

const originalFetch = globalThis.fetch
const fetchCalls = []
globalThis.fetch = async (...args) => { fetchCalls.push(args); throw new Error("Unexpected network/RPC call in Mainnet route regression") }
const previous = Object.fromEntries(["CRON_SECRET", "GH_DEPLOYMENT_PROFILE", "PI_NETWORK"].map((key) => [key, process.env[key]]))
process.env.CRON_SECRET = "run695-test-cron-secret-which-is-long-enough"
process.env.GH_DEPLOYMENT_PROFILE = "mainnet"
process.env.PI_NETWORK = "mainnet"

try {
  const withdrawable = await import("../app/api/economy/earnings/withdrawable/route.ts")
  const walletAuthorization = await import("../app/api/identity/wallet-authorization/route.ts")
  const identity = await import("../app/api/identity/me/route.ts")
  const staleHolds = await import("../app/api/economy/maintenance/release-stale-holds/route.ts")

  const balanceResponse = await withdrawable.GET(new Request("https://greenhaven.example/api/economy/earnings/withdrawable"))
  assert.equal(balanceResponse.status, 200)
  const balance = await balanceResponse.json()
  assert.equal(balance.enabled, false)
  assert.equal(balance.eligible, false)
  assert.equal(balance.reason, "MAINNET_OUTGOING_WALLET_NOT_APPROVED")
  for (const name of ["rateLimit", "getWithdrawableBalance", "getWalletAuthorization"]) assert.equal(calls[name] || 0, 0, `Mainnet withdrawable must not call ${name}`)

  reset()
  const walletGet = await walletAuthorization.GET(new Request("https://greenhaven.example/api/identity/wallet-authorization"))
  const walletPost = await walletAuthorization.POST(new Request("https://greenhaven.example/api/identity/wallet-authorization", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }))
  const walletDelete = await walletAuthorization.DELETE(new Request("https://greenhaven.example/api/identity/wallet-authorization", { method: "DELETE" }))
  assert.equal(walletGet.status, 200)
  assert.equal((await walletGet.json()).enabled, false)
  assert.equal(walletPost.status, 409)
  assert.equal(walletDelete.status, 409)
  for (const name of ["rateLimit", "getWalletAuthorization", "grantWalletAuthorization", "revokeWalletAuthorization", "verifyWalletConsentProof", "readBoundedJson", "verifyPiAccessToken", "getByGhUserId", "getByPiAppUid"]) assert.equal(calls[name] || 0, 0, `Mainnet wallet authorization must not call ${name}`)

  reset()
  const identityResponse = await identity.GET(new Request("https://greenhaven.example/api/identity/me"))
  assert.equal(identityResponse.status, 200)
  const identityBody = await identityResponse.json()
  assert.equal(identityBody.walletAuthorization.enabled, false)
  assert.equal(identityBody.walletAuthorization.reason, "MAINNET_OUTGOING_WALLET_NOT_APPROVED")
  assert.equal(calls.getWalletAuthorization || 0, 0, "Mainnet identity must not query the Testnet wallet-authorization RPC")

  reset()
  const cronHeaders = { authorization: `Bearer ${process.env.CRON_SECRET}` }
  for (const method of ["GET", "POST"]) {
    const response = await staleHolds[method](new Request("https://greenhaven.example/api/economy/maintenance/release-stale-holds", { method, headers: cronHeaders }))
    assert.equal(response.status, 200)
    const body = await response.json()
    assert.equal(body.skipped, true)
    assert.equal(body.reason, "MAINNET_FINANCIAL_EXECUTION_DISABLED")
  }
  for (const name of ["readGhcServerEnv", "rpcClaimPending", "supabaseRest", "enqueueA2uReview", "getPiA2uPayment"]) assert.equal(calls[name] || 0, 0, `Mainnet stale-hold cron must not call ${name}`)
  assert.equal(fetchCalls.length, 0, "No fetch-based Supabase/PostgREST RPC may be invoked by these Mainnet routes")
  console.log("RUN695 Mainnet route behavior: PASS — withdrawable GET, wallet authorization GET/POST/DELETE, identity GET, stale-hold cron GET/POST; zero forbidden RPC/network calls")
} finally {
  globalThis.fetch = originalFetch
  for (const [key, value] of Object.entries(previous)) if (value === undefined) delete process.env[key]; else process.env[key] = value
}
