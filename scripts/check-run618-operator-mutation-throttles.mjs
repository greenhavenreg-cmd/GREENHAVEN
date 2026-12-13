import fs from "node:fs"
import path from "node:path"

const root = process.cwd()
const helperPath = "lib/server/security/operator-rate-limit.ts"
const helper = fs.readFileSync(path.join(root, helperPath), "utf8")
const checks = []
const check = (name, condition) => {
  checks.push({ name, pass: Boolean(condition) })
  console.log(`${condition ? "PASS" : "FAIL"} ${name}`)
}

check("operator limiter uses the durable shared control-plane store", helper.includes("checkDurableRateLimit"))
check("operator limiter fails closed when durable storage is unavailable", helper.includes('onUnavailable: "deny"'))
check("operator limiter validates route-scoped bucket names", helper.includes("/^[a-z0-9][a-z0-9-]{2,79}$/"))
check("operator limiter never accepts caller identity or secret as its key", !/request\.headers|operatorKey/i.test(helper) && helper.includes("`operator-mutation:${normalized}`"))
check("operator limiter returns explicit 429/503 and Retry-After", helper.includes("durableRateLimitStatus(result)") && helper.includes('"Retry-After"'))

const routes = [
  ["disputes", "app/api/operator/operational/disputes/route.ts", "operational-disputes"],
  ["refunds", "app/api/operator/operational/refunds/route.ts", "operational-refunds"],
  ["payout corrections", "app/api/operator/operational/payout-corrections/route.ts", "operational-payout-corrections"],
  ["treasury cases", "app/api/admin/treasury/cases/route.ts", "admin-treasury-cases"],
  ["A2U orchestration", "app/api/payments/a2u/orchestration/route.ts", "payments-a2u-orchestration"],
  ["A2U qualification", "app/api/admin/a2u-qualification/route.ts", "admin-a2u-qualification"],
]
for (const [label, file, bucket] of routes) {
  const source = fs.readFileSync(path.join(root, file), "utf8")
  const authAt = source.indexOf("if (!assertOperatorKey(") >= 0
    ? source.indexOf("if (!assertOperatorKey(")
    : source.indexOf("if (!authorized(request))")
  const limitAt = source.indexOf(`enforceOperatorMutationRateLimit("${bucket}"`)
  const mutationAt = source.indexOf("readBoundedJson(request")
  check(`${label} keeps operator authentication before durable throttling`, authAt >= 0 && limitAt > authAt)
  check(`${label} throttles before parsing or mutating`, limitAt >= 0 && (mutationAt < 0 || limitAt < mutationAt))
}

const withdrawal = fs.readFileSync(path.join(root, "app/api/economy/withdrawals/operator/route.ts"), "utf8")
const withdrawalAuth = withdrawal.indexOf("if (!isWithdrawalOperator(auth.userId))")
const withdrawalLimit = withdrawal.indexOf('enforceUserMutationRateLimit(auth.userId, "withdrawal-operator-status"')
const withdrawalParse = withdrawal.indexOf("readBoundedJson(request")
check("withdrawal operator status changes are user-scoped and fail-closed throttled", withdrawal.includes('"withdrawal-operator-status", 12, 60_000, { failClosed: true }') && withdrawalLimit > withdrawalAuth && withdrawalLimit < withdrawalParse)

const failed = checks.filter((item) => !item.pass)
console.log(`RUN618 operator mutation throttles: ${checks.length - failed.length}/${checks.length} passed`)
if (failed.length) process.exitCode = 1
