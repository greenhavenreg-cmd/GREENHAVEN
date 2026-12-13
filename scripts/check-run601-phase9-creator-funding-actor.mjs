import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const route = readFileSync('app/api/admin/creator-rewards/fund/route.ts', 'utf8')
const checks = [
  ['funding route resolves a verified server identity', /resolveAuthenticatedUser\(request\)/.test(route)],
  ['missing identity is rejected before the funding RPC', route.indexOf('if (!auth') < route.indexOf('/rest/v1/rpc/gh_creator_reward_pool_fund')],
  ['development bearer identity cannot authorize funding', /auth\.source === "dev_token"/.test(route)],
  ['purpose-specific operator key remains required', /if \(!authorized\(request\)\)/.test(route)],
  ['caller-supplied operatorId is not read', !/body\.operatorId/.test(route)],
  ['RPC actor is derived from authenticated canonical user', /p_operator_id: auth\.userId/.test(route)],
  ['amount and reference validation remain enforced', /amount > 100_000_000/.test(route) && /referenceId/.test(route)],
  ['funding still calls the existing atomic server RPC', /gh_creator_reward_pool_fund/.test(route)],
  ['rate limiting remains fail-closed', /onUnavailable: "deny"/.test(route)],
  ['responses remain private and non-cacheable', /private, no-store/.test(route)],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failed++ }
console.log(`RUN601 Phase 9 creator funding actor: ${checks.length - failed}/${checks.length}`)
assert.equal(failed, 0)
