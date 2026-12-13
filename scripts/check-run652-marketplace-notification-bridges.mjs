import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (p) => fs.readFileSync(p, 'utf8')
const helper = read('lib/server/social/marketplace-workflow-notifications.ts')
const offers = read('app/api/marketplace/offers/route.ts')
const offerRespond = read('app/api/marketplace/offers/[offerId]/route.ts')
const orders = read('app/api/marketplace/orders/route.ts')
const returns = read('app/api/marketplace/returns/route.ts')
const returnRespond = read('app/api/marketplace/returns/[caseId]/route.ts')
const connectionRequest = read('app/api/connections/request/route.ts')
const connectionAccept = read('app/api/connections/accept/route.ts')
const pkg = JSON.parse(read('package.json'))
const checks = [
  ['notification bridge is server-only and informational', /Server-side, idempotent notification bridge/.test(helper) && /never changes an order/.test(helper)],
  ['event kinds cover offers, orders and buyer protection', ['offer_received','offer_updated','order_created','return_opened','return_resolved'].every(x => helper.includes(`"${x}"`))],
  ['recipient, actor and resource identifiers are validated', /SAFE_ID/.test(helper) && /recipient === actor/.test(helper)],
  ['notification dedupe key is stable per event and recipient', /marketplace:\$\{input\.kind\}:\$\{resource\}:\$\{recipient\}/.test(helper)],
  ['notifications contain no client-controlled copy or recipient', /const COPY: Record/.test(helper) && /recipientUserId: recipient/.test(helper)],
  ['offer creation notifies authoritative seller from RPC row', /recipientUserId: offer\.seller_id/.test(offers) && /notifyMarketplaceWorkflow/.test(offers)],
  ['offer transitions notify the other party from the canonical row', /recipientUserId: action === "withdraw" \|\| action === "accept_counter" \? offer\.seller_id : offer\.buyer_id/.test(offerRespond)],
  ['standard and negotiated order creation notify authoritative seller', (orders.match(/kind: "order_created"/g) || []).length === 2 && /created\.order\.sellerId/.test(orders) && /order\.sellerId/.test(orders)],
  ['return creation notifies seller from canonical return row', /recipientUserId: returnCase\.seller_id/.test(returns)],
  ['seller return response notifies buyer from canonical return row', /recipientUserId: returnCase\.buyer_id/.test(returnRespond)],
  ['connection request reports atomic outbox state after durable RPC', /readConnectionOutboxDeliveryState\(\"connection\.request\.created\", requestId\)/.test(connectionRequest) && /notification: \{ status: notificationStatus/.test(connectionRequest)],
  ['connection acceptance reports atomic outbox state after durable RPC', /readConnectionOutboxDeliveryState\(\"connection\.request\.accepted\", requestId\)/.test(connectionAccept) && /notification: \{ status: notificationStatus/.test(connectionAccept)],
  ['notification failures do not claim transaction rollback', /status: delivered \? "delivered" : "unavailable"/.test(helper)],
  ['idempotent domain replays can safely retry notification delivery', /dedupeKey: `marketplace:\$\{input\.kind\}:\$\{resource\}:\$\{recipient\}`/.test(helper) && !/const notification = [^\n]*duplicate/.test(offers + offerRespond + orders + returns + returnRespond)],
  ['new checker registered in prebuild checks', pkg.scripts['prebuild:checks'].includes('check-run652-marketplace-notification-bridges.mjs')],
  ['new checker registered in pretypecheck', pkg.scripts.pretypecheck.includes('check-run652-marketplace-notification-bridges.mjs')],
  ['new checker registered in static verification', pkg.scripts['verify:static'].includes('check-run652-marketplace-notification-bridges.mjs')],
]
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); assert.ok(ok, name) }
console.log(`RUN652 notification bridge checks: ${checks.length}/${checks.length} passed`)
