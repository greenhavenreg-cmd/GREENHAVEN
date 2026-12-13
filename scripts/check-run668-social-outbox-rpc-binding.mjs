import fs from 'node:fs'
import assert from 'node:assert/strict'

const source = fs.readFileSync('lib/server/outbox/social-domain-events.ts', 'utf8')
const checks = [
  [/^import \{ supabaseRpc \} from "@\/lib\/server\/supabase\/rest-client"$/m.test(source), 'social domain outbox imports the canonical server-side Supabase RPC helper'],
  [/supabaseRpc\("gh_connection_notification_create"/.test(source), 'connection notification uses the canonical transactional RPC'],
  [/\}, \{ timeoutMs: 15_000 \}\)/.test(source), 'connection notification RPC has a finite 15-second timeout'],
  [/if \(!result\.ok\)[\s\S]*?const data = result\.data/.test(source), 'connection notification narrows the RPC result before reading success-only data'],
  [/if \(!data \|\| data\.ok === false\)/.test(source), 'connection notification fails closed when the RPC rejects the event payload'],
]
for (const [ok, label] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`)
  assert.ok(ok, label)
}
console.log(`RUN668 social outbox RPC binding: ${checks.length}/${checks.length} passed`)
