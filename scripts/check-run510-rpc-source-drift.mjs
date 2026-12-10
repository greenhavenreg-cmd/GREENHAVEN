#!/usr/bin/env node
/**
 * RUN510: database RPC source-drift guard.
 *
 * Every gh_ or ghc_ prefixed RPC that server code calls must either be defined in
 * a canonical migration or a held Supabase proposal, or be listed in KNOWN_SOURCE_GAPS (called by live routes
 * but with no migration source in this repository). A NEW unlisted RPC fails
 * the check, so drift cannot grow silently; a listed RPC that later gains a
 * migration must be removed from the list.
 *
 * This inspects repository files only. It does not prove anything about any
 * live Supabase project: see docs/RUN510-RPC-SOURCE-DRIFT-2026-11-28.md for the
 * operator query that verifies the live catalog.
 */
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"

export const KNOWN_SOURCE_GAPS = [
  "gh_call_incoming_for_user", "gh_discovery_candidates",
  // These two live RPC dependencies still have no canonical migration or held SQL proposal source.
]
const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(name)) out.push(p)
  }
  return out
}
let sql = ""
for (const sourceDir of ["supabase/migrations", "supabase/proposals", "docs/database-proposals"]) {
  for (const f of readdirSync(sourceDir)) if (f.endsWith(".sql")) sql += readFileSync(join(sourceDir, f), "utf8").toLowerCase()
}
const defined = new Set([...sql.matchAll(/create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?"?([a-z0-9_]+)"?/g)].map((m) => m[1]))
const call = /(?:[A-Za-z]*[Rr]pc(?:<[^>]*>)?\(\s*(?:[a-zA-Z]+,\s*){0,2}|rest\/v1\/rpc\/)["'`]?((?:gh|ghc)_[a-z0-9_]+)/g
const used = new Set()
for (const root of ["app", "lib/server"]) for (const f of walk(root)) for (const m of readFileSync(f, "utf8").matchAll(call)) used.add(m[1])

const gaps = new Set(KNOWN_SOURCE_GAPS)
const unlisted = [...used].filter((n) => !defined.has(n) && !gaps.has(n)).sort()
const stale = KNOWN_SOURCE_GAPS.filter((n) => defined.has(n) || !used.has(n)).sort()
const checks = [
  [`no new RPC without migration or held-proposal source (${unlisted.join(", ") || "none"})`, unlisted.length === 0],
  [`KNOWN_SOURCE_GAPS has no stale entries (${stale.join(", ") || "none"})`, stale.length === 0],
  ["RPC inventory found", used.size > 100],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN510 RPC source drift: ${checks.length}/${checks.length} passed; ${gaps.size} known gaps tracked, ${used.size} RPCs called`)
