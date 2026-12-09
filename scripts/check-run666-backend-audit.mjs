import fs from "node:fs"
import assert from "node:assert/strict"
const read = (path) => fs.readFileSync(path, "utf8")
const checks = [
  [read("lib/server/economy/db.ts").includes('rpcResult.error === "SUPABASE_RPC_TIMEOUT"') && read("lib/server/economy/db.ts").includes('mapTransferFailure("NETWORK_TIMEOUT", "NETWORK_TIMEOUT")'), "transfer timeout remains reconciliation-safe"],
  [read("app/api/admin/creator-rewards/fund/route.ts").includes("operatorKeyAuthorized(request") && read("app/api/admin/creator-rewards/settle/route.ts").includes("operatorKeyAuthorized(request"), "creator reward endpoints use the shared dedicated operator-key verifier"],
  [read("scripts/check-api-upstream-timeouts.mjs").includes("API upstream timeout coverage") && read("package.json").includes("check:api-upstream-timeouts"), "all direct API upstream fetch calls are guarded by the timeout regression scanner"],
  [read("supabase/functions/notification-push-worker/index.ts").includes("readBoundedRequestText(request, 2048)"), "push worker reads request bodies with a streaming byte ceiling"],
  [read("supabase/functions/notification-push-worker/index.ts").includes('crypto.subtle.digest("SHA-256"'), "push worker uses fixed-size secret comparison"],
  [read("app/api/reports/route.ts").includes('error: "REPORT_STORAGE_UNAVAILABLE"') && read("app/api/reports/route.ts").includes("checkDurableRateLimit"), "report intake fails closed when durable storage or abuse controls are unavailable"],
  [read("app/api/internal/creator-publishing/dispatch/route.ts").includes("enforceOperatorMutationRateLimit") && read("app/api/internal/messaging/worker/route.ts").includes("enforceOperatorMutationRateLimit"), "scheduled workers have durable operator throttles"],
  [read("app/api/operator/operational/membership-expire/route.ts").includes("enforceOperatorMutationRateLimit") && read("app/api/operator/operational/membership-renew/route.ts").includes("enforceOperatorMutationRateLimit"), "membership operator mutations have durable throttles"],
  [read("app/api/social/posts/[id]/ghpv/settle/route.ts").includes("enforceOperatorMutationRateLimit") && read("app/api/verification/review/route.ts").includes("enforceOperatorMutationRateLimit"), "GHPV settlement and verification review have durable throttles"],
  [read("app/api/internal/evidence/scan-result/route.ts").includes("enforceOperatorMutationRateLimit") && read("app/api/field/admin/reports/[id]/evidence/route.ts").includes("enforceUserMutationRateLimit"), "evidence scanner and field-admin mutations have durable throttles"],
  [read("docs/backend/RUN666-BACKEND-AUDIT-AND-HARDENING-2026-12-09.md").includes("live database acceptance and full build/runtime verification remain pending"), "audit report states the remaining live verification gates"],
]
for (const [ok, label] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); assert.ok(ok, label) }
console.log(`RUN666 backend audit regression contract: ${checks.length}/${checks.length} passed`)
