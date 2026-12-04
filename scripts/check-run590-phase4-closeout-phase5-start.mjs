#!/usr/bin/env node
/** RUN590 — Phase 4 source closeout and Phase 5 commerce foundation gate. */
import { readFileSync } from "node:fs"
const read = (p) => readFileSync(p, "utf8")
const pkg = JSON.parse(read("package.json"))
const wallet = read("contexts/domains/wallet-read-provider.tsx")
const walletScreen = read("features/wallet/wallet-screen.tsx")
const walletV2 = read("lib/domains/wallet-v2.ts")
const ledger = read("lib/domains/economy-ledger.ts")
const summary = read("app/api/economy/wallet/summary/route.ts")
const orderCreate = read("app/api/marketplace/orders/route.ts")
const orderPay = read("app/api/marketplace/orders/[orderId]/pay/route.ts")
const orderStore = read("lib/server/marketplace/order-store.ts")
const cart = read("lib/marketplace/cart.ts")
const checks = [
  ["wallet read requests bypass HTTP cache", walletV2.includes('cache: "no-store"')],
  ["wallet snapshot is bound to canonical account", wallet.includes("isWalletSnapshotForIdentity(wallet, requestUserId)")],
  ["wallet provider rejects unreconciled ledger state", wallet.includes("isWalletSnapshotReconciled(wallet)")],
  ["wallet balance never falls back to local domain cache", /const balance = authoritativeWallet\.availableGhc \?\? 0/.test(walletScreen) && !/availableGhc \?\? wallet\?\.balance/.test(walletScreen)],
  ["wallet pending and locked amounts are server-sourced", /const pending = authoritativeWallet\.pendingGhc \?\? 0/.test(walletScreen) && /const locked = authoritativeWallet\.lockedGhc \?\? 0/.test(walletScreen)],
  ["zero-balance state requires a confirmed server wallet", /const lowBalance = walletConfirmed && balance === 0/.test(walletScreen)],
  ["wallet summary authenticates and derives user from session", summary.includes("resolveAuthenticatedUser") && summary.includes("p_user_id: auth.userId")],
  ["wallet summary explicitly disables caching", summary.includes('"Cache-Control": "no-store, no-cache, max-age=0, must-revalidate"')],
  ["ledger ignores other-account transactions", ledger.includes("if (tx.userId !== userId) continue")],
  ["transfer, spend, withdrawal and reward routes remain in static verification", pkg.scripts["verify:static"].includes("check-run582-financial-boundary-audit.mjs") && pkg.scripts["verify:static"].includes("generate-run583-financial-rpc-trace.mjs")],
  ["Pi and GHC are kept as distinct assets", read("lib/asset-separation.ts").includes("ASSET_POLICY")],
  ["membership lifecycle and entitlement sources exist", ["app/api/membership/status/route.ts", "app/api/membership/benefits/route.ts", "lib/domains/membership-domain.ts", "lib/membership-entitlement-catalog.ts"].every((p) => { try { read(p); return true } catch { return false } })],
  ["order creation ignores client price and seller authority", orderCreate.includes("void body.unitPrice") && orderCreate.includes("void body.sellerId") && orderCreate.includes("createReservedOrder")],
  ["order creation requires stable idempotency key", orderCreate.includes("IDEMPOTENCY_KEY_REQUIRED") && orderCreate.includes("Idempotency-Key")],
  ["order creation delegates inventory and price to locked database RPC", orderCreate.includes("gh_marketplace_order_create_reserved") || orderStore.includes("gh_marketplace_order_create_reserved")],
  ["order creation rejects own-inventory purchase", orderCreate.includes("CANNOT_BUY_OWN")],
  ["payment route verifies authenticated buyer ownership", orderPay.includes("order.buyerId !== auth.userId")],
  ["payment route uses durable order total and currency", orderPay.includes("Number(order.totalAmount)") && orderPay.includes("PAYMENT_CURRENCY_MISMATCH")],
  ["payment route has idempotent verified-payment recovery", orderPay.includes("idempotent: true") && orderPay.includes('paymentStatus === "verified"')],
  ["cart namespace is restricted to server-verified canonical identity", cart.includes('verificationState === "server_verified"') && cart.includes('authState === "authenticated"')],
  ["Phase 4/5 gate is registered in static and prebuild verification", pkg.scripts["verify:static"].includes("check-run590-phase4-closeout-phase5-start.mjs") && pkg.scripts["prebuild:checks"].includes("check-run590-phase4-closeout-phase5-start.mjs")],
  ["RUN590 runtime test is registered in static and prebuild verification", pkg.scripts["verify:static"].includes("test-run590-wallet-reconciliation.mjs") && pkg.scripts["prebuild:checks"].includes("test-run590-wallet-reconciliation.mjs")],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); if (!ok) failed++ }
console.log(`\nRUN590 Phase 4 closeout + Phase 5 foundation: ${checks.length - failed}/${checks.length}`)
if (failed) process.exit(1)
