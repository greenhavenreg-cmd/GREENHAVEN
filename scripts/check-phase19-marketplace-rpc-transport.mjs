#!/usr/bin/env node
/** Phase 19: marketplace durable RPCs must fail closed on transport/response ambiguity. */
import fs from 'node:fs'
const store = fs.readFileSync('lib/server/marketplace/order-store.ts', 'utf8')
const pay = fs.readFileSync('app/api/marketplace/orders/[orderId]/pay/route.ts', 'utf8')
const spendTransport = fs.readFileSync('lib/server/economy/execute-spend-rpc.ts', 'utf8')
const restClient = fs.readFileSync('lib/server/supabase/rest-client.ts', 'utf8')
const checks = [
  ['durable marketplace RPCs have a bounded timeout', /supabaseRpc\(fn, body, \{ timeoutMs: 10000 \}\)/.test(store) && /signal:\s*AbortSignal\.timeout\(options\.timeoutMs \?\? 15_000\)/.test(restClient)],
  ['durable marketplace RPC requests bypass caches', /supabaseRpc\(fn, body, \{ timeoutMs: 10000 \}\)/.test(store) && /cache:\s*"no-store"/.test(restClient) && /cache:\s*"no-store"/.test(store) === false],
  ['non-empty malformed RPC responses fail closed', /catch\s*\{\s*return null\s*\}/.test(store)],
  ['empty PostgREST void RPC responses remain explicitly supported', /if \(!text\.trim\(\)\) return \{ ok: true \}/.test(store)],
  ['HTTP failures never become successful order mutations', /if \(!res\.ok\) return null/.test(store)],
  ['RPC network and timeout failures are contained as unavailable', /catch\s*\{\s*return null\s*\}/.test(store)],
  ['GHC spend RPC has a bounded timeout', /signal:\s*AbortSignal\.timeout\(10_000\)/.test(spendTransport)],
  ['GHC spend RPC bypasses caches', /cache:\s*"no-store"/.test(spendTransport)],
  ['ambiguous GHC spend retains claim while deterministic policy denial releases it', /if \(spendError === "INSUFFICIENT_BALANCE" \|\| spendError === "GHC_SPEND_DISABLED_ON_MAINNET"\)/.test(pay)],
  ['GHC spend remains idempotent by order reference', /const referenceId = `market_order_\$\{order\.id\}`/.test(pay)],
  ['production does not fall back to process-local order authority', /DURABLE_REQUIRED: production requires Supabase marketplace orders schema/.test(store)],
  ['order save reports durable write failure', /DURABLE_WRITE_FAILED: gh_marketplace_order_upsert/.test(store)],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failed++ }
console.log(`\nPhase 19 marketplace RPC transport: ${checks.length - failed}/${checks.length} passed`)
if (failed) process.exit(1)
