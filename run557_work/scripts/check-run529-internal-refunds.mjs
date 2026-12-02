import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const migration = readFileSync('supabase/migrations/20261129140001_platform_checkout_internal_refunds.sql','utf8')
const adapter = readFileSync('lib/server/payments/platform-refund.ts','utf8')
for (const token of ["ghc_balance:","gh_earnings:",'FOR SHARE','REFUND_EXCEEDS_ORIGINAL_DEBIT','IDEMPOTENCY_PAYLOAD_CONFLICT','PLATFORM_PURCHASE_REFUND','related_entry_id','REVOKE ALL','GRANT EXECUTE']) assert.ok(migration.includes(token),`missing migration invariant: ${token}`)
for (const token of ['ghc_platform_purchase_refund','gh_earnings_platform_purchase_refund','piToAtomic','INVALID_GHC_REFUND_PRECISION','INVALID_PI_REFUND_PRECISION','originalReference']) assert.ok(adapter.includes(token),`missing adapter invariant: ${token}`)
assert.ok(!adapter.includes('fetch('),'refund adapter must use centralized RPC transport')
console.log('RUN529 internal refund contract: PASS (16 source assertions)')
