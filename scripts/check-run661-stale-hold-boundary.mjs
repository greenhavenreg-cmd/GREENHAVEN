#!/usr/bin/env node
/** RUN661: strict runtime validation at the privileged stale-hold maintenance boundary. */
import { readFileSync } from "node:fs"
const route = readFileSync("app/api/economy/maintenance/release-stale-holds/route.ts", "utf8")
const contract = readFileSync("lib/server/economy/stale-hold-contract.ts", "utf8")
const pkg = JSON.parse(readFileSync("package.json", "utf8"))
const checks = [
  ["stale-hold route has no TypeScript any escape hatch", !/\bas any\b|Record<string,\s*any>|Array<Record<string,\s*any>>/.test(route)],
  ["RPC JSON is narrowed to a record before property access", /const data: unknown = await r\.json\(\)\.catch\(\(\) => null\)[\s\S]{0,120}isJsonRecord\(data\)/.test(route)],
  ["RPC row arrays discard malformed non-object entries", /jsonRecordArray\(res\.needsOperatorReview\)/.test(route) && /jsonRecordArray\(res\.needsProviderCheck\)/.test(route)],
  ["payout review identifiers are bounded and required", /boundedString\(item\.requestId, 128\)/.test(route) && /boundedString\(item\.userId, 128\)/.test(route)],
  ["atomic amounts are validated as safe integers", /safeAtomicInteger\(item\.grossAtomic\)/.test(route)],
  ["matured reward query has an explicit response byte ceiling", /maxResponseBytes:\s*512\s*\*\s*1024/.test(route)],
  ["maintenance RPC response is narrowed before use", /const rawData: unknown = await response\.json\(\)\.catch\(\(\) => null\)[\s\S]{0,100}isJsonRecord\(rawData\)/.test(route)],
  ["safe atomic parser rejects negative, fractional and unsafe values", /Number\.isSafeInteger\(parsed\) && parsed >= 0/.test(contract)],
  ["RUN661 static and runtime tests are registered in prebuild", pkg.scripts?.["prebuild:checks"]?.includes("check-run661-stale-hold-boundary.mjs") && pkg.scripts?.["prebuild:checks"]?.includes("test-run661-stale-hold-contract.mjs")],
  ["RUN661 boundary is registered in pretypecheck and static verification", pkg.scripts?.pretypecheck?.includes("check-run661-stale-hold-boundary.mjs") && pkg.scripts?.["verify:static"]?.includes("check-run661-stale-hold-boundary.mjs")],
]
for (const [name, ok] of checks) console.log(`${ok ? "PASS" : "FAIL"} ${name}`)
console.log(`\nRUN661 stale-hold boundary: ${checks.filter(([, ok]) => ok).length}/${checks.length} passed`)
if (checks.some(([, ok]) => !ok)) process.exit(1)
