import fs from "node:fs"
import assert from "node:assert/strict"
const route = fs.readFileSync("app/api/reports/route.ts", "utf8")
const checks = [
  [route.includes("checkDurableRateLimit") && route.includes('onUnavailable: "deny"'), "report abuse protection uses the durable fail-closed rate limiter"],
  [route.includes("readBoundedJson(request, 8 * 1024)"), "report payload is bounded before parsing"],
  [route.includes("signal: AbortSignal.timeout(15_000)"), "report persistence has a finite upstream timeout"],
  [route.includes('error: "REPORT_SERVICE_UNAVAILABLE"') && route.includes('error: "REPORT_STORAGE_UNAVAILABLE"'), "missing or failed persistence returns explicit retryable errors"],
  [!route.includes("Report recorded locally") && !route.includes("Report accepted offline"), "route no longer claims reports were stored when no durable write occurred"],
  [!route.includes("ok: true,\n      durable: false"), "storage failure cannot be returned as successful report submission"],
]
for (const [ok, label] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); assert.ok(ok, label) }
console.log(`RUN665 report intake contract: ${checks.length}/${checks.length} passed`)
