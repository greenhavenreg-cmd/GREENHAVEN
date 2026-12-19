import { readFileSync } from "node:fs"
import { spawnSync } from "node:child_process"
const rt = readFileSync("lib/pi-runtime.ts", "utf8")
const pay = readFileSync("lib/pi-u2a-payment.ts", "utf8")
const consent = readFileSync("lib/client/pi-wallet-consent.ts", "utf8")
let pass = 0, fail = 0
const t = (n, ok) => { console.log(`${ok ? "PASS" : "FAIL"} ${n}`); ok ? pass++ : fail++ }
t("runtime records the scopes of the last successful Pi.authenticate", /lastAuthenticatedScopes = scopes\.filter/.test(rt))
t("ensurePiPaymentsScope re-authorizes with username+payments only when payments is missing", /export async function ensurePiPaymentsScope/.test(rt) && /piAuthenticateOfficial\(\["username", "payments"\]\)/.test(rt) && /if \(piScopesCoverPayments\(lastAuthenticatedScopes\)\) return \{ ok: true, reauthorized: false \}/.test(rt))
const startAt = pay.indexOf("export async function startUserToAppPayment")
const scopeAt = pay.indexOf("const paymentScopePromise = ensurePiPaymentsScope()", startAt)
const firstAwaitAt = pay.indexOf("await ", startAt)
t("payment permission is requested synchronously before the first await in startUserToAppPayment", startAt >= 0 && scopeAt > startAt && firstAwaitAt > scopeAt)
t("every U2A payment (marketplace listing, curation, membership) awaits the scope gate before createPayment", /const scoped = await paymentScopePromise/.test(pay) && pay.indexOf("const scoped = await paymentScopePromise") < pay.indexOf("Pi.createPayment("))
t("payment errors about the payments scope become a safe, actionable message", (pay.match(/payments\.\{0,12\}scope/g) || []).length >= 2 && /Nothing was charged/.test(pay))
t("wallet consent still requests only wallet_address (unchanged by design)", /piAuthenticateOfficial\(\["wallet_address"\]\)/.test(consent))
t("exported to the three payment surfaces through one helper", ["components/ghc/marketplace-screen.tsx", "contexts/ghc-context.tsx", "lib/gh-pay/client.ts"].every((f) => /startUserToAppPayment/.test(readFileSync(f, "utf8"))))
const p = spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", "--experimental-strip-types", "--experimental-loader=./scripts/ts-alias-loader.mjs", "scripts/test-run523-pi-payments-scope.mjs"], { encoding: "utf8" })
process.stdout.write(p.stdout); if (p.status) process.stderr.write(p.stdout + p.stderr)
t("payments scope behaviour test passes", p.status === 0)
console.log(`RUN523 Pi payments scope: ${pass}/${pass + fail} passed`)
process.exit(fail ? 1 : 0)
