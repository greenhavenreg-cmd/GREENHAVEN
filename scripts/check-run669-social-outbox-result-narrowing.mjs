import fs from 'node:fs'
import assert from 'node:assert/strict'

const source = fs.readFileSync('lib/server/outbox/social-domain-events.ts', 'utf8')
const handler = source.slice(source.indexOf('export const socialDomainOutboxHandler'))
const rpcBranch = handler.slice(handler.indexOf('const result = await supabaseRpc("gh_connection_notification_create"'), handler.indexOf('return\n  }'))
const checks = [
  [/if \(!result\.ok\)\s*\{[\s\S]*?throw Object\.assign/.test(rpcBranch), 'RPC error branch exits before accessing success-only response data'],
  [/if \(!result\.ok\)[\s\S]*?const data = result\.data/.test(rpcBranch), 'success-only data access follows the discriminant narrowing guard'],
  [/if \(!data \|\| data\.ok === false\)/.test(rpcBranch), 'malformed or rejected RPC payload remains fail-closed'],
  [/\}, \{ timeoutMs: 15_000 \}\)/.test(rpcBranch), 'RPC retains its finite 15-second timeout'],
]
for (const [ok, label] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`)
  assert.ok(ok, label)
}
console.log(`RUN669 social outbox result narrowing: ${checks.length}/${checks.length} passed`)
