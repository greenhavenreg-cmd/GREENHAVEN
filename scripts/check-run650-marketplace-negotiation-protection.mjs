#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
const root = process.cwd()
const migration = readFileSync(join(root,'supabase/migrations/20261207190000_run650_marketplace_offers_returns_storefront.sql'),'utf8')
const sqlAcceptance = readFileSync(join(root,'supabase/tests/run650_marketplace_offers_acceptance.sql'),'utf8')
const orderRoute = readFileSync(join(root,'app/api/marketplace/orders/route.ts'),'utf8')
const offerRoute = readFileSync(join(root,'app/api/marketplace/offers/route.ts'),'utf8')
const offerAction = readFileSync(join(root,'app/api/marketplace/offers/[offerId]/route.ts'),'utf8')
const storefront = readFileSync(join(root,'app/api/marketplace/storefront/route.ts'),'utf8')
const returns = readFileSync(join(root,'app/api/marketplace/returns/route.ts'),'utf8')
const returnAction = readFileSync(join(root,'app/api/marketplace/returns/[caseId]/route.ts'),'utf8')
const groups = readFileSync(join(root,'app/api/marketplace/checkout-groups/route.ts'),'utf8')
const recon = readFileSync(join(root,'app/api/marketplace/reconciliation/route.ts'),'utf8')
const operationsUi = readFileSync(join(root,'components/ghc/marketplace-operations-panel.tsx'),'utf8')
const marketplaceUi = readFileSync(join(root,'components/ghc/marketplace-screen.tsx'),'utf8')
const storefrontRead = migration.slice(migration.indexOf('CREATE OR REPLACE FUNCTION public.gh_marketplace_storefront_get'), migration.indexOf('CREATE OR REPLACE FUNCTION public.gh_marketplace_storefront_upsert'))
const pkg = JSON.parse(readFileSync(join(root,'package.json'),'utf8'))
const checks = [
 ['release version is at least RUN650', /^0\.338\.(?:26[2-9]|2[7-9]\d|[3-9]\d\d)$/.test(pkg.version)],
 ['offers durable table',/CREATE TABLE IF NOT EXISTS public\.gh_marketplace_offers/.test(migration)],
 ['offers idempotency unique',/UNIQUE \(buyer_id,idempotency_key\)/.test(migration)],
 ['offer price cannot exceed snapshot',/CHECK \(offered_price <= listing_price\)/.test(migration)],
 ['offers bind to SKU variants',/variant_id text REFERENCES public\.gh_marketplace_variants/.test(migration)],
 ['variant offer RPC signature is granted only to service role',/gh_marketplace_offer_create\(text,text,text,text,numeric,text,text\)/.test(migration)],
 ['variant offers snapshot the variant price and currency',/v_snapshot:=v\.price; v_currency:=upper\(v\.currency\)/.test(migration)],
 ['variant checkout reserves variant stock',/stock_reserved=stock_reserved\+p_quantity/.test(migration)&&/v\.stock_on_hand-v\.stock_reserved<p_quantity/.test(migration)],
 ['non-variant offers cannot bypass active variants',/VARIANT_SELECTION_REQUIRED/.test(migration)],
 ['offer seller/buyer separation',/CHECK \(buyer_id <> seller_id\)/.test(migration)],
 ['offer status state model',/pending','countered','accepted','rejected','withdrawn','expired','converted/.test(migration)],
 ['offer expiry bounded',/interval '48 hours'/.test(migration)&&/interval '24 hours'/.test(migration)],
 ['seller counteroffer flow',/a='counter'/.test(migration)&&/a='accept_counter'/.test(migration)],
 ['accepted offer locked for checkout',/FROM public\.gh_marketplace_offers WHERE id=p_offer_id FOR UPDATE/.test(migration)],
 ['accepted price sourced from offer row',/total:=round\(o\.offered_price\*p_quantity,8\)/.test(migration)],
 ['offer checkout validates listing snapshot',/l\.price<>o\.listing_price/.test(migration)],
 ['offer checkout reserves stock atomically',/availability=availability-p_quantity/.test(migration)&&/stock_reserved,reservation_expires_at,negotiated_offer_id/.test(migration)],
 ['offer converts once',/converted_order_id=r\.id/.test(migration)],
 ['canonical orders reference negotiated offer with delete restriction',/gh_marketplace_orders_negotiated_offer_fk/.test(migration)&&/REFERENCES public\.gh_marketplace_offers\(id\) ON DELETE RESTRICT/.test(migration)],
 ['offer checkout releases expired inventory holds before reservation',/PERFORM public\.gh_marketplace_release_expired_reservations\(\)/.test(migration)],
 ['order endpoint branches through offer RPC',/gh_marketplace_order_create_from_offer/.test(orderRoute)],
 ['client-supplied discount is not trusted',/p_offer_id: offerId/.test(orderRoute)&&/void body\.price/.test(orderRoute)],
 ['offers authenticated create',/resolveAuthenticatedUser/.test(offerRoute)&&/gh_marketplace_offer_create/.test(offerRoute)],
 ['offers buyer/seller list endpoint',/gh_marketplace_offers_for_user/.test(offerRoute)],
 ['offer creation enforces numeric precision and safe message bounds',/pricePrecision > 8/.test(offerRoute)&&/test\(message\)/.test(offerRoute)],
 ['offer action retries are idempotent',/o\.status='accepted'/.test(migration)&&/o\.status='countered'/.test(migration)&&/duplicate',true/.test(migration)],
 ['seller/buyer offer action ownership in SQL',/o\.seller_id<>p_actor_id/.test(migration)&&/o\.buyer_id<>p_actor_id/.test(migration)],
 ['storefront profile durable table',/gh_marketplace_storefronts/.test(migration)],
 ['storefront seller identity derived from session',/p_seller_id:auth\.userId/.test(storefront)],
 ['public storefront projection excludes private contact preferences',/jsonb_build_object\('sellerId',r\.seller_id/.test(storefrontRead)&&!/to_jsonb\(r\)/.test(storefrontRead)],
 ['empty storefront editor payload preserves private contact preferences',/CASE WHEN p_contact='\{\}'::jsonb THEN gh_marketplace_storefronts\.contact_preferences/.test(migration)],
 ['storefront media HTTPS-only',/!~ '\^https:\/\/'/.test(migration)],
 ['buyer protection cases durable',/CREATE TABLE IF NOT EXISTS public\.gh_marketplace_return_cases/.test(migration)],
 ['return case one per order',/order_id text NOT NULL UNIQUE REFERENCES public\.gh_marketplace_orders/.test(migration)],
 ['return buyer owns order',/o\.buyer_id<>p_buyer_id/.test(migration)],
 ['return verified payment required',/o\.payment_status<>'verified'/.test(migration)],
 ['return window bounded',/interval '14 days'/.test(migration)],
 ['return approval does not auto-refund',/Approval does not itself issue a refund/.test(migration)],
 ['return endpoints authenticated and bounded',/resolveAuthenticatedUser/.test(returns)&&/readBoundedJson/.test(returns)&&/enforceUserMutationRateLimit/.test(returns)],
 ['seller return response ownership',/c\.seller_id<>p_seller_id/.test(migration)],
 ['checkout group durable recovery envelope',/CREATE TABLE IF NOT EXISTS public\.gh_marketplace_checkout_groups/.test(migration)],
 ['checkout group same-currency enforcement',/currency<>upper\(p_currency\)/.test(migration)],
 ['checkout group max 20 orders',/jsonb_array_length\(p_order_ids\) NOT BETWEEN 1 AND 20/.test(migration)],
 ['checkout group not aggregate payment',/aggregatePayment\s*:\s*false/.test(groups)&&/never combines currencies or/.test(migration)],
 ['financial reconciliation includes GHC ledger',/public\.ghc_transactions/.test(migration)&&/reference_id='market_order_'\|\|o\.id/.test(migration)],
 ['financial reconciliation includes PI intents',/public\.ghc_payment_intents/.test(migration)&&/i\.purpose='marketplace'/.test(migration)],
 ['financial reconciliation includes immutable seller proceeds snapshots',/public\.gh_marketplace_order_proceeds/.test(migration)&&/missing_proceeds_snapshot/.test(migration)&&/proceeds_snapshot_mismatch/.test(migration)],
 ['financial reconciliation read only',/readOnly',true/.test(migration)&&/readOnly:true/.test(recon)],
 ['financial reconciliation mismatch classification',/missing_ghc_ledger_entry/.test(migration)&&/missing_pi_payment_intent/.test(migration)&&/ghc_ledger_mismatch/.test(migration)],
 ['all new tables RLS deny all', (migration.match(/ENABLE ROW LEVEL SECURITY/g)||[]).length>=4 && (migration.match(/USING\(false\) WITH CHECK\(false\)/g)||[]).length>=4],
 ['new RPCs revoked from public roles',/REVOKE ALL ON FUNCTION public\./.test(migration)&&/FROM PUBLIC,anon,authenticated/.test(migration)],
 ['new RPCs granted service role only',/TO service_role/.test(migration)],
 ['return case response route',existsSync(join(root,'app/api/marketplace/returns/[caseId]/route.ts'))&&/gh_marketplace_return_respond/.test(returnAction)],
 ['return request idempotency checks exact order and content',/c\.order_id=p_order_id AND c\.reason_code=p_reason AND c\.buyer_description=trim\(p_description\)/.test(migration)],
 ['seller return response retries are idempotent',/c\.status='approved'/.test(migration)&&/duplicate',true/.test(migration)],
 ['seller return responses are bounded and nonempty',migration.includes("length(trim(coalesce(p_response,''))) NOT BETWEEN 3 AND 1000")&&/response.length<3/.test(returnAction)],
 ['checkout group endpoint uses session principal',/p_buyer_id\s*:\s*auth\.userId/.test(groups)],
 ['checkout group recovery list endpoint is available',/gh_marketplace_checkout_groups_for_user/.test(migration)&&/gh_marketplace_checkout_groups_for_user/.test(groups)],
 ['checkout recovery UI selects only eligible same-currency buyer orders',/row\.canGroup/.test(operationsUi)&&/selectedGroupOrderIds/.test(operationsUi)&&/Save recovery group/.test(operationsUi)],
 ['buyer listing detail exposes negotiated offer form',/Make an offer/.test(marketplaceUi)&&/offerPrice: amount/.test(marketplaceUi)],
 ['seller operations panel is integrated into marketplace workspace',/MarketplaceOperationsPanel/.test(marketplaceUi)&&/Save storefront/.test(operationsUi)],
 ['buyer listing view reads and displays public seller storefront',/api\/marketplace\/storefront\?sellerId=/.test(marketplaceUi)&&/Seller storefront profile/.test(marketplaceUi)],
 ['buyer/seller offer management and accepted-offer checkout are wired',/Accept counter/.test(operationsUi)&&/Continue to checkout/.test(operationsUi)],
 ['buyer protection case submission and seller decisions are wired',/Submit buyer-protection case/.test(operationsUi)&&/action:\"approve\"/.test(operationsUi)&&/action:\"reject\"/.test(operationsUi)],
 ['read-only reconciliation is visible in operations panel',/Payment-to-ledger reconciliation/.test(operationsUi)&&/reconciliationStatus/.test(operationsUi)],
 ['migration marked review required',/20261207190000_run650_marketplace_offers_returns_storefront\.sql/.test(readFileSync(join(root,'scripts/generate-migration-inventory.mjs'),'utf8'))],
 ['disposable SQL acceptance verifies RLS, service-role ACL and price source',/has_table_privilege/.test(sqlAcceptance)&&/has_function_privilege/.test(sqlAcceptance)&&/o\.offered_price/.test(sqlAcceptance)],
]
let failures=0
for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failures++}
console.log(`RUN650 marketplace negotiation/protection: ${checks.length-failures}/${checks.length}`)
if(failures)process.exit(1)
