import fs from "node:fs"
import path from "node:path"
import crypto from "node:crypto"

const root = process.cwd()
let passed = 0
const check = (name, ok) => {
  if (!ok) {
    console.error(`FAIL ${name}`)
    process.exitCode = 1
  } else {
    passed += 1
    console.log(`PASS ${name}`)
  }
}
const read = (file) => fs.readFileSync(path.join(root, file), "utf8")
const contract = JSON.parse(read("config/mainnet-release-contract.json"))
const plan = JSON.parse(read("supabase/MAINNET-MIGRATION-PLAN-RUN684.json"))
const env = read("config/mainnet.env.example")
const rootEnv = read(".env.example")
const sqlFile = "supabase/migrations-mainnet/20261211220000_run684_mainnet_atomic_pi_marketplace.sql"
const sql = read(sqlFile)
const orderStore = read("lib/server/marketplace/order-store.ts")
const orderRoute = read("app/api/marketplace/orders/route.ts")
const payRoute = read("app/api/marketplace/orders/[orderId]/pay/route.ts")
const listingRoute = read("app/api/marketplace/listings/route.ts")
const wallet = read("features/wallet/wallet-screen.tsx")
const balance = read("features/wallet/wallet-balance.tsx")
const communities = read("components/ghc/communities-screen.tsx")
const matches = read("components/ghc/match-screen.tsx")
const marketplaceUi = read("components/ghc/marketplace-screen.tsx")
const css = read("app/gh-mainnet-experience-run684.css")
const manifest = read("supabase/MAINNET-MIGRATION-REVIEW-RUN684-2026-12-11.csv")
const testnetApplyOrder = read("supabase/TESTNET_APPLY_ORDER.md")
const mainnetReleaseEnv = read("release/mainnet/.env.example")

check("dedicated Mainnet deployment profile", contract.profile === "mainnet" && contract.piNetwork === "mainnet")
check("Pi SDK sandbox disabled", contract.piSdkSandbox === false && /NEXT_PUBLIC_PI_SANDBOX=false/.test(env))
check("Mainnet profile explicitly exported to browser", /NEXT_PUBLIC_GH_DEPLOYMENT_PROFILE=mainnet/.test(env) && /NEXT_PUBLIC_PI_NETWORK=mainnet/.test(env))
check("dedicated Mainnet release boundary carries the byte-identical Mainnet template without Testnet-only flags", mainnetReleaseEnv === env && !/^PI_NETWORK=testnet$/m.test(mainnetReleaseEnv) && !/^NEXT_PUBLIC_PI_SANDBOX=true$/m.test(mainnetReleaseEnv) && !/^PI_A2U_TESTNET_ONLY=/m.test(mainnetReleaseEnv))
check("RUN684 migration is explicitly Mainnet-only and excluded from Testnet apply order", /20261211220000_run684_mainnet_atomic_pi_marketplace\.sql,MAINNET_ONLY,HOLD_FOR_DISPOSABLE_PG17_REHEARSAL/.test(manifest) && /20261211220000_run684_mainnet_atomic_pi_marketplace\.sql.*MAINNET_ONLY.*DO_NOT_APPLY_TESTNET/.test(testnetApplyOrder))
check("Production host aligned with verified project record", /greenhaven-mauve\.vercel\.app/.test(env))
check("root environment remains separately Testnet-fenced", /PI_NETWORK=testnet/.test(rootEnv) && /Mainnet is not configured/.test(rootEnv))
check("separate Vercel and Supabase projects documented", contract.projectSeparation.vercel.includes("Dedicated Mainnet") && contract.projectSeparation.supabase.includes("Dedicated Mainnet"))
check("no automatic migration application", plan.automaticApply === false && contract.migrationPolicy.automaticApply === false)
check("live history mismatch blocks migration release", plan.observedLiveHistory.rows === 136 && plan.observedLiveHistory.unmatchedRows === 127 && plan.observedLiveHistory.unmatchedHistoryAction.startsWith("Do not"))
<<<<<<< HEAD
check("migration inventory includes all 285 source files", plan.sourceInventory.total === 285 && plan.sourceInventory.excludeFromMainnetCandidate === 14 && manifest.split(/\r?\n/).filter((line) => line.trim().length > 0).length === 286)
check("applied auth migrations are marked do-not-replay", plan.observedLiveHistory.nameOnlyIdentityCandidates.length === 2 && plan.observedLiveHistory.exactSourceSha256Matches === 2 && plan.observedLiveHistory.normalizedSqlCandidateMatches === 7)
=======
check("migration inventory includes all 286 Mainnet candidate source files", plan.sourceInventory.total === 287 && plan.sourceInventory.appliedMainnetExactSource === 10 && manifest.split(/\r?\n/).filter((line) => line.trim().length > 0).length === 288)
check("applied auth migrations are marked do-not-replay", plan.observedLiveHistory.knownAppliedSourceMigrations.every((name) => manifest.includes(`${name},REVIEW_REQUIRED,APPLIED_MAINNET_DO_NOT_REPLAY`)))

>>>>>>> 141106ae367eede1215316f0f70be2f9b8d2bcd0
check("new Mainnet-only migration exists and hash matches", fs.existsSync(path.join(root, sqlFile)) && crypto.createHash("sha256").update(read(sqlFile)).digest("hex") === plan.newMainnetOnlyMigration.sha256)
check("Mainnet reservation RPC locks authoritative listing", /gh_marketplace_listings[\s\S]*FOR UPDATE/.test(sql))
check("Mainnet reservation RPC rejects non-Pi listing currency", /upper\(COALESCE\(v_listing\.currency, ''\)\) <> 'PI'/.test(sql))
check("idempotent GHC replay is rejected", /upper\(COALESCE\(v_existing\.currency, ''\)\) <> 'PI'/.test(sql))
check("variant and non-variant reservations delegate only after Pi lock", /gh_marketplace_order_create_variant_reserved/.test(sql) && /gh_marketplace_order_create_reserved\(p_row, p_idempotency_key\)/.test(sql))
check("variant checkout fails closed when its Mainnet schema is not installed", /VARIANT_CHECKOUT_NOT_READY/.test(sql) && /to_regprocedure\('public\.gh_marketplace_order_create_variant_reserved/.test(sql))
check("new RPC is service-role only", /REVOKE ALL ON FUNCTION public\.gh_marketplace_order_create_pi_reserved[\s\S]*FROM PUBLIC, anon, authenticated/.test(sql) && /GRANT EXECUTE ON FUNCTION public\.gh_marketplace_order_create_pi_reserved[\s\S]*TO service_role/.test(sql))
check("Mainnet order store uses atomic RPC", /gh_marketplace_order_create_pi_reserved/.test(orderStore) && /isMainnetDeployment\(\)/.test(orderStore))
check("order route delegates currency authority to locked RPC", !orderRoute.includes("getListing(listingId)") && orderRoute.includes("gh_marketplace_order_create_pi_reserved"))
check("legacy GHC orders cannot be paid or recovered on Mainnet", /PI_ONLY_PAYMENT_REQUIRED_ON_MAINNET/.test(payRoute) && /order\.currency/.test(payRoute))
check("Mainnet listing create and browse require Pi", /currency !== "PI"/.test(listingRoute) && /isPiOnlyCommerceEnabled\(\) \? "PI"/.test(listingRoute))
check("Mainnet wallet is Pi-first and hides GHC selector", /isMainnetClient\(\)/.test(wallet) && /mainnetOnly=\{isMainnetClient\(\)\}/.test(wallet) && /!mainnetOnly/.test(balance))
check("recording screens receive RUN684 redesign layer", /gh-ecosystem-hero/.test(css) && /gh-world-profile-cover/.test(css) && /gh-marketplace-listing-grid/.test(css))
check("Communities and Matches screens use the RUN684 visual layer", communities.includes('data-gh-experience="mainnet-run684"') && matches.includes('data-gh-experience="mainnet-run684"') && /gh-community-directory-grid/.test(css) && /gh-world-matches/.test(css))
check("Marketplace empty cart is redesigned with useful checkout steps", /gh-mainnet-cart-empty/.test(marketplaceUi) && /Discover/.test(marketplaceUi) && /Compare/.test(marketplaceUi) && /Checkout/.test(marketplaceUi))
check("reduced-motion support retained", /prefers-reduced-motion: reduce/.test(css))
console.log(`RUN684 Mainnet boundary and product checks: ${passed}/28`)
