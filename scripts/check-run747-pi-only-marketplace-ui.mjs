#!/usr/bin/env node
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const marketplace = readFileSync("components/ghc/marketplace-screen.tsx", "utf8")
const listingRoute = readFileSync("app/api/marketplace/listings/route.ts", "utf8")
assert.ok(marketplace.includes('import { isMainnetClient, isPiOnlyCommerceClient } from "@/lib/client/pi-only-commerce"'), "Marketplace must use the immutable network policy helper")
assert.ok(marketplace.includes('if (isPiOnlyCommerceClient() && String(listing.currency || "GHC").toUpperCase() !== "PI")'), "Legacy non-Pi listings must not offer checkout")
assert.ok(marketplace.includes('.filter((c) => !isPiOnlyCommerceClient() || c === "PI").map((c) => ('), "Seller currency choices must follow the Pi-only policy")
assert.ok(marketplace.includes('.filter((rail) => !isPiOnlyCommerceClient() || rail === "PI").map((rail) => ('), "Listing fee choices must follow the Pi-only policy")
assert.ok(marketplace.includes('useState<"GHC" | "PI">(isPiOnlyCommerceClient() ? "PI" : "GHC")'), "New listing currency must default to Pi when required")
assert.ok(marketplace.includes('useState<ListingFeeRail>(isPiOnlyCommerceClient() ? "PI" : "GHC")'), "New listing fees must default to Pi when required")
assert.ok(marketplace.includes('mode === "edit" && currency !== "PI"'), "Legacy GHC listings must be identified in edit mode")
assert.ok(marketplace.includes("the existing price will not be converted automatically"), "Legacy listing price must never be silently re-denominated")
assert.ok(marketplace.includes('disabled={busy || photoBusy || (isPiOnlyCommerceClient() && mode === "edit" && currency !== "PI")}'), "Legacy GHC listing edits must be blocked until safely recreated")
assert.ok(listingRoute.includes('isPiOnlyCommerceEnabled() && currency !== "PI"'), "Server must independently reject non-Pi listing currency")
assert.ok(listingRoute.includes("PI_CURRENCY_REQUIRED"), "Server must return the stable Pi-only policy error")
console.log("RUN747 Pi-only Marketplace UI: PASS (network policy, seller controls, legacy listing safety, server enforcement)")
