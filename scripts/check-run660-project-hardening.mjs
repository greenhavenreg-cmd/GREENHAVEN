#!/usr/bin/env node
/** RUN660: project-wide boundary spot checks for the audit remediation batch. */
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"

const checks = []
const check = (name, ok) => {
  checks.push(Boolean(ok))
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`)
}
const read = (path) => readFileSync(path, "utf8")
const contract = read("lib/domains/economy-transfer-contract.ts")
const accept = read("app/api/economy/transfer-requests/[requestId]/accept/route.ts")
const cancel = read("app/api/economy/transfer-requests/[requestId]/cancel/route.ts")
const decline = read("app/api/economy/transfer-requests/[requestId]/decline/route.ts")
const db = read("lib/server/economy/db.ts")
const marketplaceMigration = read("supabase/migrations/20261207190000_run650_marketplace_offers_returns_storefront.sql")

check("transfer error normalization is part of the canonical typed contract", /export function normalizeTransferErrorCode\(value: unknown\): GhcTransferErrorCode/.test(contract))
check("transfer error normalizer has a closed allowlist", /GHC_TRANSFER_ERROR_CODES = new Set<GhcTransferErrorCode>/.test(contract))
check("untrusted authorization aliases normalize to AUTH_REQUIRED", /REQUEST_NOT_AUTHORIZED.*AUTH_REQUIRED/.test(contract) && /NOT_AUTHORIZED.*AUTH_REQUIRED/.test(contract))
check("unknown transfer error codes fail closed to TRANSFER_FAILED", /: "TRANSFER_FAILED"/.test(contract))
check("accept route normalizes database error codes before mapping", /normalizeTransferErrorCode\(result\.code\)/.test(accept))
check("accept route normalizes process-store error codes", /normalizeTransferErrorCode\(result\.error\.code\)/.test(accept))
check("cancel route normalizes database and process-store error codes", (cancel.match(/normalizeTransferErrorCode\(/g) || []).length >= 2)
check("decline route normalizes database and process-store error codes", (decline.match(/normalizeTransferErrorCode\(/g) || []).length >= 2)
check("economy RPC adapter normalizes untrusted error codes", /normalizeTransferErrorCode\(row\.code\)/.test(db))
check("financial transfer routes contain no any escape hatches", !/\bas any\b/.test(accept + cancel + decline + db))

const pkg = JSON.parse(read("package.json"))
check("Node runtime remains pinned to the supported 24.15 release line", pkg.engines?.node === "^24.15.0" && read(".nvmrc").trim() === "24.15.0")
const testnet = read("config/testnet-payments.env.example")
check("Testnet outbound Pi payout requests remain disabled by owner policy", /^PI_A2U_ENABLED=false$/m.test(testnet) && /^PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=false$/m.test(testnet) && /^PI_A2U_TESTNET_ONLY=true$/m.test(testnet))
check("Testnet outbound payout execution remains disabled while the process route keeps its server-side gate", /^PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=false$/m.test(testnet) && /PI_EARNINGS_PAYOUT_EXECUTION_ENABLED/.test(read("app/api/economy/earnings/withdrawals/process/route.ts")))
check("Testnet automatic payout execution remains disabled", /^PI_EARNINGS_AUTO_EXECUTE=false$/m.test(testnet))
check("Pi sandbox remains enabled in Testnet profile", /^NEXT_PUBLIC_PI_SANDBOX=true$/m.test(testnet))
check("Pi network remains explicitly Testnet", /^PI_NETWORK=testnet$/m.test(testnet))

const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name)
  const stat = statSync(path)
  return stat.isDirectory() ? walk(path) : [path]
})
const sdkFiles = walk("app").concat(walk("lib"), walk("components"), walk("contexts"), walk("hooks"), walk("features"))
  .filter((path) => /\.(?:ts|tsx|js|mjs)$/.test(path) && /pi-backend|stellar-sdk/.test(read(path)))
const forbiddenSdkFiles = sdkFiles.filter((path) => /^(components|contexts|hooks|features)\//.test(path) || (!path.startsWith("app/api/") && !path.startsWith("lib/server/")))
check("Pi backend SDK references remain outside client-facing source trees", forbiddenSdkFiles.length === 0)
const protectedMarketplaceRpcs = [
  "gh_marketplace_offer_create", "gh_marketplace_offer_respond", "gh_marketplace_order_create_from_offer",
  "gh_marketplace_storefront_get", "gh_marketplace_storefront_upsert", "gh_marketplace_return_create",
  "gh_marketplace_return_respond", "gh_marketplace_checkout_group_upsert", "gh_marketplace_checkout_groups_for_user",
  "gh_marketplace_offers_for_user", "gh_marketplace_returns_for_user", "gh_marketplace_financial_reconciliation_for_user",
]
check("RUN650 privileged Marketplace RPCs have explicit PUBLIC/anon/authenticated revocations", protectedMarketplaceRpcs.every((name) => new RegExp(`REVOKE\\s+ALL\\s+ON\\s+FUNCTION\\s+public\\.${name}\\s*\\(`, "i").test(marketplaceMigration)))
if (forbiddenSdkFiles.length) console.error(forbiddenSdkFiles.join("\n"))

const passed = checks.filter(Boolean).length
console.log(`\nRUN660 project hardening: ${passed}/${checks.length} passed`)
if (passed !== checks.length) process.exit(1)
