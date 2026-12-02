#!/usr/bin/env node
/** RUN518: the server role keeps read access to tables the app queries over REST; grants stay SELECT-only and service_role-only. */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const sql = readFileSync("supabase/migrations/20261129100001_run518_service_role_select_grants.sql", "utf8")
const code = sql.replace(/--.*$/gm, "")
// Statements only: string literals (table-name arrays, exception text) must not trip the keyword checks.
const stmts = code.replace(/'[^']*'/g, "''")
const grant = /GRANT SELECT ON TABLE([\s\S]*?)TO service_role;/.exec(code)
const tables = grant ? [...grant[1].matchAll(/public\.([a-z_]+)/g)].map((m) => m[1]) : []
const required = ["ghc_economy_events", "ghc_payment_intents", "ghc_transactions", "gh_system_announcements"]
const checks = [
  ["grants SELECT to service_role on 27 distinct tables", tables.length === 27 && new Set(tables).size === 27],
  ["covers the four tables denied in the Testnet logs", required.every((t) => tables.includes(t))],
  ["grants nothing except SELECT", !/\bGRANT\s+(?!SELECT\b)/i.test(stmts)],
  ["never grants to anon, authenticated or PUBLIC", !/\bTO\s+[^;]*\b(anon|authenticated|PUBLIC)\b/i.test(stmts)],
  ["does not revoke or alter policies", !/\b(REVOKE|DROP|ALTER|DELETE|UPDATE|INSERT)\b/i.test(stmts)],
  ["checks required tables exist and verifies the privilege afterwards", /to_regclass/.test(code) && /has_table_privilege\('service_role'/.test(code)],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN518 service_role grants: ${checks.length}/${checks.length} passed`)
