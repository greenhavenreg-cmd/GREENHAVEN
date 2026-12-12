import { existsSync } from "node:fs"
import { dirname, extname, resolve as resolvePath } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
const root = process.cwd()
const fixtures = resolvePath(root, "scripts/fixtures/run695")
const map = new Map([
  ["next/server", "next-server.mjs"],
  ["@/lib/server/economy/auth", "auth.mjs"],
  ["@/lib/server/security/control-plane", "control-plane.mjs"],
  ["@/lib/server/earnings/unified-ledger", "ledger.mjs"],
  ["@/lib/server/identity/pi-identity-store", "identity-store.mjs"],
  ["@/lib/server/identity/wallet-consent", "wallet-consent.mjs"],
  ["@/lib/server/identity/wallet-authorization", "wallet-authorization.mjs"],
  ["@/lib/server/http/read-bounded-json", "read-bounded-json.mjs"],
  ["@/lib/server/economy/pi-only-commerce", "pi-only-commerce.mjs"],
  ["@/lib/server/economy/env", "economy-env.mjs"],
  ["@/lib/server/economy/db", "economy-db.mjs"],
  ["@/lib/server/supabase/rest-client", "supabase-rest.mjs"],
  ["@/lib/server/payments/a2u-orchestration", "a2u-orchestration.mjs"],
  ["@/lib/server/payments/pi-platform-a2u", "pi-platform-a2u.mjs"],
  ["@/lib/server/economy/stale-hold-contract", "stale-hold-contract.mjs"],
  ["@/lib/server/economy/public-id", "public-id.mjs"],
  ["@/lib/domains/greenhaven-id", "greenhaven-id.mjs"],
  ["@/lib/server/economy/testnet-unlock", "testnet-unlock.mjs"],
])
export async function resolve(specifier, context, nextResolve) {
  const fixture = map.get(specifier)
  if (fixture) return { url: pathToFileURL(resolvePath(fixtures, fixture)).href, shortCircuit: true }
  if (specifier.startsWith("@/")) {
    let file = resolvePath(root, specifier.slice(2))
    if (!extname(file)) file += ".ts"
    if (existsSync(file)) return { url: pathToFileURL(file).href, shortCircuit: true }
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    const file = resolvePath(dirname(fileURLToPath(context.parentURL)), specifier)
    if (!extname(file) && existsSync(`${file}.ts`)) return { url: pathToFileURL(`${file}.ts`).href, shortCircuit: true }
    if (existsSync(file)) return { url: pathToFileURL(file).href, shortCircuit: true }
  }
  return nextResolve(specifier, context)
}
