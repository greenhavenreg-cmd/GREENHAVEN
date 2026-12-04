import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const root = process.cwd()
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const orderCreate = read('app/api/marketplace/orders/route.ts')
const pay = read('app/api/marketplace/orders/[orderId]/pay/route.ts')
const commerce = read('app/api/marketplace/orders/[orderId]/commerce/route.ts')
const transition = read('app/api/marketplace/orders/[orderId]/transition/route.ts')
const detail = read('app/api/marketplace/orders/[orderId]/route.ts')
const timeline = read('app/api/marketplace/orders/[orderId]/timeline/route.ts')
const store = read('lib/server/marketplace/order-store.ts')
const fulfilment = read('lib/marketplace/fulfilment.ts')
const reserveSql = read('supabase/migrations/20261022010079_atomic_marketplace_inventory_reservation.sql')
const variantSql = read('supabase/migrations/20261107180001_marketplace_sku_variants_atomic_inventory.sql')
const fulfilmentSql = read('supabase/migrations/20261107190001_marketplace_fulfilment_tracking_timeline.sql')
const transitionSql = read('supabase/migrations/20261101160002_marketplace_atomic_order_transitions.sql')
const messaging = read('app/api/messaging/conversations/[conversationId]/messages/route.ts')
const inbox = read('app/api/messaging/conversations/route.ts')
const messageStore = read('lib/server/messaging/message-store.ts')
const notification = read('app/api/notifications/route.ts')
const phase5 = read('docs/phase5/RUN591-PHASE5-CLOSEOUT.md')
const phase6 = read('docs/phase6/RUN591-PHASE6-MESSAGING-COMMUNICATION-START.md')
const checks = [
  ['order creation accepts only listing/variant/quantity and ignores client financial identity fields', /void body\.(unitPrice|sellerId|listingTitle|currency|totalAmount|price)/.test(orderCreate)],
  ['order creation requires a bounded stable idempotency key', /idempotencyKey\.length < 8/.test(orderCreate) && /Idempotency-Key/.test(orderCreate)],
  ['durable order creation fails closed without the database reservation RPC', /DURABLE_RESERVATION_REQUIRED/.test(store) && /gh_marketplace_order_create_reserved/.test(store)],
  ['reservation SQL serializes inventory and buyer-scoped idempotency', /FOR UPDATE/.test(reserveSql) && /idempotency/.test(reserveSql.toLowerCase()) && /buyer_id/.test(reserveSql)],
  ['variant reservation locks SKU identity and stock in the dedicated RPC', /gh_marketplace_order_create_variant_reserved/.test(variantSql) && /FOR UPDATE/.test(variantSql)],
  ['payment route claims reserved inventory before spend', /claimOrderForPayment/.test(pay) && pay.indexOf('claimOrderForPayment') < pay.indexOf('spend')],
  ['payment route uses the durable order amount and currency, not client totals', /Number\(order\.totalAmount\)/.test(pay) && /orderCurrency = String\(order\.currency/.test(pay) && /void body\.amount/.test(pay)],
  ['payment claim recovery is explicit and release occurs only after definite failure', /releaseOrderPaymentClaim/.test(pay) && /verified/.test(pay)],
  ['buyer and seller order detail access is participant-only', /order\.buyerId !== auth\.userId && order\.sellerId !== auth\.userId/.test(detail)],
  ['order timeline is authenticated, participant-scoped and no-store', /listOrderTimeline\(orderId, auth\.userId\)/.test(timeline) && /no-store/.test(timeline)],
  ['fulfilment mutation checks participant access before accepting actions', commerce.indexOf('order.buyerId !== auth.userId') < commerce.indexOf('const input = parseMarketplaceFulfilmentInput')],
  ['fulfilment parser bounds notes, tracking and ETA', /boundedText\(row\.note, 500\)/.test(fulfilment) && /boundedText\(row\.trackingUrl, 500\)/.test(fulfilment) && /INVALID_ESTIMATED_DELIVERY/.test(fulfilment)],
  ['tracking URLs require HTTPS and reject embedded credentials', /parsed\.protocol !== "https:"/.test(fulfilment) && /parsed\.username \|\| parsed\.password/.test(fulfilment)],
  ['fulfilment SQL requires verified payment and enforces method-specific delivery state', /payment_status<>'verified'/.test(fulfilmentSql) && /v_method='shipping'/.test(fulfilmentSql) && /service_active/.test(fulfilmentSql)],
  ['fulfilment events are persisted through the existing immutable event journal', /gh_marketplace_order_timeline/.test(fulfilmentSql) && /FOR UPDATE/.test(fulfilmentSql)],
  ['timeline RPC denies non-participants and is service-role only', /p_actor_id/.test(fulfilmentSql) && /REVOKE ALL ON FUNCTION public\.gh_marketplace_order_timeline/.test(fulfilmentSql) && /TO service_role/.test(fulfilmentSql)],
  ['generic transition cannot mint payment verification or refund outcomes', /PAYMENT_TRANSITION_FORBIDDEN/.test(transition) && /REFUND_TRANSITION_FORBIDDEN/.test(transition)],
  ['paid cancellation requires a separate reconciled refund path', /PAID_ORDER_CANCEL_REQUIRES_REFUND/.test(transition) && /payment_status IN \('verified','refunded'\)/.test(transitionSql)],
  ['database transition RPC fences live payment claims and unreconciled refunds', /payment_claimed_at IS NOT NULL/.test(transitionSql) && /REFUND_NOT_RECONCILED/.test(transitionSql)],
  ['order status RPC is not represented as a financial settlement function', /does not settle payments, issue refunds, or mutate wallet\/ledger balances/.test(transitionSql)],
  ['seller payout intake explicitly creates a review request without transfer', /No funds have been transferred/.test(read('app/api/marketplace/payouts/route.ts'))],
  ['Phase 5 closeout records refund/dispute/review/payout operational gaps honestly', ['refund', 'dispute adjudication', 'reviews', 'payout'].every((term) => phase5.toLowerCase().includes(term))],
  ['message reads retain authentication, membership checks and bounded fail-closed rate limits', /resolveAuthenticatedUser/.test(messaging) && /onUnavailable: "deny"/.test(messaging) && /isMember/.test(messageStore)],
  ['inbox read outage does not masquerade as an empty inbox', /onUnavailable: "deny"/.test(inbox) && /503/.test(inbox)],
  ['message writes preserve durable receipt/idempotency handling', /receipt/.test(messageStore) && /idempot/.test(messageStore.toLowerCase())],
  ['notification read surface remains authenticated and no-store', /resolveAuthenticatedUser/.test(notification) && /no-store/.test(notification)],
  ['Phase 6 kickoff defines communication and messaging integration scope', ['Inbox and conversation lifecycle', 'Delivery, receipts and retries', 'Attachments and media ownership', 'Calls and presence', 'Notifications and deep links', 'Community and commerce conversations'].every((term) => phase6.includes(term))],
  ['Phase 6 kickoff keeps existing privacy and account-isolation boundaries', /canonical account identity/.test(phase6) && /participant membership/.test(phase6)],
  ['RUN591 gate is registered in static and prebuild verification', pkg.scripts['verify:static'].includes('check-run591-phase5-closeout-phase6-start.mjs') && pkg.scripts['prebuild:checks'].includes('check-run591-phase5-closeout-phase6-start.mjs')],
  ['release package and lockfile versions remain synchronized', pkg.version === lock.version && pkg.version === lock.packages[''].version],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN591 Phase 5 closeout / Phase 6 start: ${checks.length}/${checks.length} passed`)
