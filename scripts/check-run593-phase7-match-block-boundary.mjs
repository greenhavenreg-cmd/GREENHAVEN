import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const route = readFileSync("app/api/matching/signal/route.ts", "utf8")
const migration = readFileSync("supabase/migrations/20261203190000_run594_atomic_matching_block_boundary.sql", "utf8")
const checks = [
  ["HTTP route delegates block enforcement to atomic durable RPC", route.includes("Block policy is enforced atomically inside ghc_match_signal_upsert") && !route.includes("ghc_user_blocks?or=")],
  ["matching RPC checks both block directions before writing", /ghc_match_signal_upsert[\s\S]*?ghc_user_blocks[\s\S]*?blocker_id = p_from_user_id[\s\S]*?blocker_id = p_to_user_id[\s\S]*?INSERT INTO public\.ghc_match_signals/.test(migration)],
  ["block and match mutations share transaction-scoped pair lock", (migration.match(/pg_advisory_xact_lock\(hashtextextended\(v_pair_key, 0\)\)/g) || []).length === 2],
  ["blocked pairs are rejected by the database", migration.includes("RAISE EXCEPTION 'RELATIONSHIP_BLOCKED'") && route.includes('rpcMessage.includes("RELATIONSHIP_BLOCKED")')],
  ["block insertion removes existing match signals", /DELETE FROM public\.ghc_match_signals[\s\S]*?from_user_id = p_blocker_id[\s\S]*?from_user_id = p_blocked_id/.test(migration)],
]
for (const [label, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); assert.ok(ok, label) }
console.log(`RUN593/594 matching block boundary: ${checks.length}/${checks.length} PASS`)
