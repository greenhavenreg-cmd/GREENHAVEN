import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const sql = read('supabase/proposals/20261213_authoritative_rpc_source_recovery.sql')
const acceptance = read('supabase/tests/run728_authoritative_rpc_source_recovery_acceptance.sql')
const calls = read('app/api/messaging/calls/route.ts')
const discovery = read('app/api/social/people/discover/route.ts')
const checks = [
  ['source recovery remains a proposal, not a migration', fs.existsSync(new URL('../supabase/proposals/20261213_authoritative_rpc_source_recovery.sql', import.meta.url)) && !fs.existsSync(new URL('../supabase/migrations/20261213_authoritative_rpc_source_recovery.sql', import.meta.url))],
  ['call RPC provenance is canonical Testnet definition', sql.includes('151c94d3fb3a6b837289c0a492da897fec2248c20c64b7e75f12d545ab43f13b') && sql.includes('returns {ok, call}')],
  [`Mainnet call RPC response divergence is documented`, sql.includes(`Mainnet's same-named RPC is DIFFERENT`)],
  ['discovery RPC provenance is canonical Mainnet definition', sql.includes('ba2f5510b058ade0de864ca39c1090ddc7cd84644d3daaaf825608ec65e8c6ab')],
  ['both RPCs use fixed pg_catalog/public/pg_temp search path', (sql.match(/SET search_path = pg_catalog, public, pg_temp/g) || []).length === 2],
  ['both RPCs are revoked from public clients and granted only to service role', (sql.match(/REVOKE ALL ON FUNCTION/g) || []).length === 2 && (sql.match(/GRANT EXECUTE ON FUNCTION .* TO service_role/g) || []).length === 2],
  ['discovery returns the rowset consumed by the API route', sql.includes('RETURNS TABLE(') && discovery.includes('Array.isArray(result.data)')],
  ['call RPC preserves the API route single-call response contract', calls.includes('data.call') && sql.includes("jsonb_build_object('ok',true,'call',v_call)")],
  ['acceptance covers SECURITY DEFINER, ACL, fixed path and dependencies', acceptance.includes('RUN728_SECURITY_DEFINER_REQUIRED') && acceptance.includes('RUN728_CALL_RPC_ACL_INVALID') && acceptance.includes('RUN728_DEPENDENCY_TABLE_MISSING')],
]
for (const [name, ok] of checks) { assert.equal(ok, true, name); console.log(`PASS ${name}`) }
console.log(`RUN728 authoritative RPC source recovery: ${checks.length}/${checks.length} passed`)
