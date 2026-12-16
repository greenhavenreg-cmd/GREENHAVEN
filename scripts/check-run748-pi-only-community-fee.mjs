#!/usr/bin/env node
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const route = readFileSync("app/api/communities/route.ts", "utf8")
const modal = readFileSync("components/ghc/create-group-modal.tsx", "utf8")
assert.ok(route.includes('import { isPiOnlyCommerceEnabled } from "@/lib/server/economy/pi-only-commerce"'), "Community creation route must use the server-side network commerce policy")
assert.ok(route.includes('const requestedFeeCurrency = String(body.feeCurrency || "").toUpperCase() === "PI" ? "PI" : "GHC"'), "Requested fee rail must be normalized before policy enforcement")
assert.ok(route.includes('quoteCommunityCreateFee(isPiOnlyCommerceEnabled() ? "PI" : requestedFeeCurrency)'), "Deployed Mainnet and Testnet community fees must be forced to Pi")
assert.ok(!route.includes('quoteCommunityCreateFee(\n    String(body.feeCurrency || "").toUpperCase() === "PI" ? "PI" : "GHC"\n  )'), "Client-supplied GHC must not bypass the server policy")
assert.ok(modal.includes('import { isPiOnlyCommerceClient } from "@/lib/client/pi-only-commerce"'), "Community creation UI must use the client network policy")
assert.ok(modal.includes('(["GHC", "PI"] as const).filter((rail) => !isPiOnlyCommerceClient() || rail === "PI").map((rail) => {'), "Community creation fee selector must hide GHC on deployed Pi-only networks")
assert.ok(modal.includes('feeCurrency: isPiOnlyCommerceClient() ? "PI" : "GHC"'), "Community creation must default to Pi in deployed Pi-only networks")
console.log("RUN748 Pi-only Community creation: PASS (server-enforced fee rail, client selector, safe default)")
