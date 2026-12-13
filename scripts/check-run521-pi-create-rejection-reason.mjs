import { readFileSync } from "node:fs"
import { spawnSync } from "node:child_process"
const a2u = readFileSync("lib/server/payments/pi-platform-a2u.ts", "utf8")
const route = readFileSync("app/api/economy/earnings/withdrawals/execute/route.ts", "utf8")
let pass = 0, fail = 0
const t = (n, ok) => { console.log(`${ok ? "PASS" : "FAIL"} ${n}`); ok ? pass++ : fail++ }
t("reason read only from response.data error/code through safeProviderCode", /piA2uErrorProviderReason/.test(a2u) && /safeProviderCode\(body\.error\)/.test(a2u) && !/error_message/.test(a2u.split("piA2uErrorProviderReason")[1].split("export function piA2uErrorDiagnostic")[0].replace(/\/\*[\s\S]*?\*\//g,"")))
t("diagnostic includes HTTP status and reason", /_HTTP_\$\{status\}_\$\{reason\}/.test(a2u))
t("recovery classification untouched (still 4xx without payment)", /status === 400 \|\| status === 401 \|\| status === 403 \|\| status === 404 \|\| status === 422/.test(a2u))
t("route still logs and returns the diagnostic code", /diagnosticCode:failureCode/.test(route))
const r = spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", "--experimental-strip-types", "--experimental-loader=./scripts/ts-alias-loader.mjs", "scripts/test-run521-pi-create-rejection-reason.mjs"], { encoding: "utf8" })
process.stdout.write(r.stdout)
t("behaviour test passes", r.status === 0)
if (r.status) process.stderr.write(r.stderr)
console.log(`RUN521 provider rejection reason: ${pass}/${pass + fail} passed`)
process.exit(fail ? 1 : 0)
