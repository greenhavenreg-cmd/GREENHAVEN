import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const route = readFileSync("app/api/matching/signal/route.ts", "utf8")
const migration = readFileSync("supabase/migrations/20261203190000_run594_atomic_matching_block_boundary.sql", "utf8")
const checks = [
  ["HTTP route delegates block enforcement to durable RPC", route.includes("Block policy is enforced atomically inside ghc_match_signal_upsert") && !route.includes("ghc_user_blocks?or=")],
  ["matching RPC acquires transaction-scoped pair lock before block read", /ghc_match_signal_upsert[\s\S]*?pg_advisory_xact_lock[\s\S]*?IF EXISTS[\s\S]*?ghc_user_blocks[\s\S]*?INSERT INTO public\.ghc_match_signals/.test(migration)],
  ["block mutation acquires the identical canonical pair lock", /gh_block_set[\s\S]*?pg_advisory_xact_lock\(hashtextextended\(v_pair_key, 0\)\)/.test(migration)],
  ["block mutation removes both-direction match signals", /DELETE FROM public\.ghc_match_signals[\s\S]*?from_user_id = p_blocker_id[\s\S]*?from_user_id = p_blocked_id/.test(migration)],
  ["RPC keeps service-role-only execution", /REVOKE ALL ON FUNCTION public\.ghc_match_signal_upsert\(text, text, text\) FROM PUBLIC[\s\S]*?GRANT EXECUTE ON FUNCTION public\.ghc_match_signal_upsert\(text, text, text\) TO service_role/.test(migration)],
  ["blocked RPC errors map to HTTP 403", /RELATIONSHIP_BLOCKED[\s\S]*?status: 403/.test(route)],
]
for (const [label, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); assert.ok(ok, label) }
console.log(`RUN594 atomic matching/block boundary: ${checks.length}/${checks.length} PASS`)
