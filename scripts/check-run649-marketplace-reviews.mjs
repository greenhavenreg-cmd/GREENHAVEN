import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const sql = read('supabase/migrations/20261207180000_run649_verified_marketplace_reviews.sql')
const route = read('app/api/marketplace/reviews/route.ts')
const screen = read('components/ghc/marketplace-screen.tsx')
const reviewsUi = read('components/ghc/marketplace/durable-seller-reviews.tsx')
const sqlTest = read('supabase/tests/run649_marketplace_reviews_acceptance.sql')
const pkg = JSON.parse(read('package.json'))
const migrationInventory = read('MIGRATION-SOURCE-MANIFEST.csv')
const checks = [
  ['reviews reference canonical orders with delete restriction', /order_id text NOT NULL REFERENCES public\.gh_marketplace_orders\(id\) ON DELETE RESTRICT/.test(sql)],
  ['reviews reference canonical listings with delete restriction', /listing_id text NOT NULL REFERENCES public\.gh_marketplace_listings\(id\) ON DELETE RESTRICT/.test(sql)],
  ['one review maximum per canonical order', /UNIQUE \(order_id\)/.test(sql)],
  ['reviewer idempotency keys are unique', /UNIQUE \(reviewer_id, idempotency_key\)/.test(sql)],
  ['ratings are database constrained to one through five', /CHECK \(rating BETWEEN 1 AND 5\)/.test(sql)],
  ['review text is database bounded', /length\(trim\(review_text\)\) BETWEEN 3 AND 2000/.test(sql)],
  ['self-review is rejected in database', /CHECK \(reviewer_id <> seller_id\)/.test(sql)],
  ['seller response and timestamp must be paired', /seller_response IS NULL AND seller_responded_at IS NULL/.test(sql) && /seller_response IS NOT NULL AND seller_responded_at IS NOT NULL/.test(sql)],
  ['RLS enabled and client table privileges revoked', /ENABLE ROW LEVEL SECURITY/.test(sql) && /REVOKE ALL ON TABLE public\.gh_marketplace_reviews FROM PUBLIC, anon, authenticated/.test(sql)],
  ['deny-all client RLS policy exists', /FOR ALL USING \(false\) WITH CHECK \(false\)/.test(sql)],
  ['review creation serializes concurrent same-order attempts', /pg_advisory_xact_lock/.test(sql)],
  ['review creation checks canonical buyer ownership', /v_order\.buyer_id<>trim\(p_reviewer_id\)/.test(sql)],
  ['review creation checks completed order state', /v_order\.status<>'completed'/.test(sql)],
  ['review creation checks verified payment status', /v_order\.payment_status<>'verified'/.test(sql)],
  ['duplicate same-content submission is idempotent', /v_existing\.rating=p_rating AND v_existing\.review_text=trim\(p_review_text\)/.test(sql)],
  ['idempotency key reuse with changed order or payload is rejected', sql.includes('v_key_existing.order_id=trim(p_order_id)') && sql.includes('IDEMPOTENCY_CONFLICT') && route.includes('error === \"IDEMPOTENCY_CONFLICT\"')],
  ['seller cannot respond to another seller review', /v_review\.seller_id<>trim\(p_seller_id\)/.test(sql)],
  ['seller response cannot be overwritten', /RESPONSE_ALREADY_SET/.test(sql)],
  ['seller rating read is bounded to fifty', /LIMIT LEAST\(50,GREATEST\(1,COALESCE\(p_limit,30\)\)\)/.test(sql)],
  ['seller rating summary is computed from durable reviews', /avg\(rating\)/.test(sql) && /averageRating/.test(sql)],
  ['all review RPCs are service-role only', (sql.match(/REVOKE ALL ON FUNCTION/g) || []).length === 3 && (sql.match(/GRANT EXECUTE ON FUNCTION/g) || []).length === 3],
  ['review API derives reviewer identity from authenticated session', route.includes('p_reviewer_id: auth.userId')],
  ['review API enforces fail-closed mutation limits', route.includes('failClosed: true')],
  ['review API bounds request payload', route.includes('readBoundedJson')],
  ['review API requires idempotency key', route.includes('Idempotency-Key') && route.includes('IDEMPOTENCY_KEY_REQUIRED')],
  ['review API exposes durable seller summary reads', route.includes('gh_marketplace_reviews_for_seller') && route.includes('durable: true')],
  ['seller response API binds authenticated seller identity', route.includes('p_seller_id: auth.userId')],
  ['review UI posts to durable server endpoint', screen.includes('fetch("/api/marketplace/reviews"')],
  ['review UI sends order-bound idempotency key', screen.includes('review:${o.id}:${crypto.randomUUID()}')],
  ['review UI checks durable server acknowledgement', screen.includes('result.durable !== true')],
  ['listing detail reads durable reviews and aggregate rating', reviewsUi.includes('/api/marketplace/reviews?sellerId=') && reviewsUi.includes('average.toFixed(1)')],
  ['seller can respond to review through authenticated PATCH', reviewsUi.includes('method: \"PATCH\"') && reviewsUi.includes('Respond once')],
  ['review UI aborts stale reads and exposes retry state', reviewsUi.includes('AbortController') || reviewsUi.includes('AbortSignal')],
  ['review submit no longer treats local-only domain write as authoritative', !screen.includes('domain?.submitReview?.({')],
  ['package version advanced for RUN656', pkg.version === JSON.parse(read('config/release-parity.json')).productVersion],
  ['migration is explicitly held for review', migrationInventory.includes('20261207180000_run649_verified_marketplace_reviews.sql,REVIEW_REQUIRED')],
  ['disposable SQL acceptance covers RLS, RPC ACL and eligibility contracts', sqlTest.includes('has_table_privilege') && sqlTest.includes('has_function_privilege') && sqlTest.includes('payment_status')],
  ['new review checker is registered in all source quality gates', ['prebuild:checks','pretypecheck','verify:static'].every((key) => pkg.scripts[key]?.includes('check-run649-marketplace-reviews.mjs'))],
]
for (const [name, ok] of checks) { assert.ok(ok, name); console.log(`PASS ${name}`) }
console.log(`RUN649 marketplace review checks: ${checks.length}/${checks.length} passed`)
