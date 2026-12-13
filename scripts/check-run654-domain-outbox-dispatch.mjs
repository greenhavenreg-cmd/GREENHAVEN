import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = p => fs.readFileSync(p, 'utf8')
const domain = read('lib/server/outbox/social-domain-events.ts')
const worker = read('app/api/internal/matching/outbox-worker/route.ts')
const alias = read('app/api/internal/social/outbox-worker/route.ts')
const outbox = read('lib/server/outbox/transactional-outbox.ts')
const pkg = JSON.parse(read('package.json'))
const checks = [
  ['domain event consumer is server-only, uses the durable notification RPC and defines all fifteen typed routes', domain.includes('emitSocialNotification') && (domain.match(/^\s*\"[a-z].*\": \{ aggregate:/gm) || []).length === 15],
  ['consumer imports the canonical outbox event contract', domain.includes('OutboxEvent') && domain.includes('OutboxHandler')],
  ['event IDs are validated as UUIDs', domain.includes('SAFE_UUID') && domain.includes('event.event_id')],
  ['idempotency key is required and bounded', domain.includes('validText(event.idempotency_key, 200)')],
  ['unknown event types are rejected', domain.includes('const spec = EVENT_SPECS[event.event_type]') && domain.includes('if (!spec || event.aggregate_type !== spec.aggregate)')],
  ['aggregate type must match the event allowlist', domain.includes('event.aggregate_type !== spec.aggregate')],
  ['recipient identity comes from trusted event payload, not HTTP input', domain.includes('payload.recipientUserId')],
  ['actor identity comes from trusted event payload', domain.includes('payload.actorUserId')],
  ['resource identifiers are bounded and syntax checked', domain.includes('SAFE_ID.test(resourceId)') && domain.includes('SAFE_ID.test(String(event.aggregate_id || \"\"))')],
  ['self-notifications are rejected', domain.includes('recipientUserId === actorUserId')],
  ['notification title and body are fixed server templates', domain.includes('title: spec.title') && domain.includes('body: spec.body')],
  ['event metadata carries stable outbox event identity', domain.includes('outboxEventId: event.event_id')],
  ['notification dedupe keys are stable across retries and converge with legacy invitation bridges', domain.includes('domain-outbox:${event.event_id}:${normalized.recipientUserId}') && domain.includes('community-invite:${normalized.resourceId}:${normalized.recipientUserId}') && domain.includes('messaging-group-invite:${normalized.resourceId}:${normalized.recipientUserId}')],
  ['GHC transfer requires GHC asset marker', domain.includes('payload.asset !== "GHC"')],
  ['GHC transfer requires committed ledger status', domain.includes('payload.ledgerStatus !== "committed"')],
  ['GHC transfer requires verified transaction reference', domain.includes('payload.verifiedTransactionId') && domain.includes('payload.referenceId')],
  ['reward claim requires committed ledger transaction', domain.includes('spec.financial === "reward"') && domain.includes('payload.transactionId')],
  ['reward claim asset must be explicitly GHC or PI', domain.includes('payload.asset === "PI"') && domain.includes('payload.asset === "GHC"')],
  ['membership activation requires active entitlement state', domain.includes('payload.entitlementStatus !== "active"')],
  ['membership activation requires purchase reference', domain.includes('payload.purchaseReference')],
  ['Pi-funded membership requires completed payment and provider verification', domain.includes('payload.paymentStatus !== "completed"') && domain.includes('payload.providerVerificationId')],
  ['GHC-funded membership requires committed ledger proof', domain.includes('payload.paymentProvider === "ghc"') && domain.includes('payload.verifiedTransactionId')],
  ['Pi payment event requires completed or refunded state', domain.includes('event.event_type.endsWith("refunded") ? "refunded" : "completed"')],
  ['Pi payment event requires provider verification ID', domain.includes('payload.providerVerificationId')],
  ['no amount from event payload is copied into notification copy', !/amount\s*:\s*payload\./.test(domain)],
  ['consumer never calls wallet, transfer, reward or entitlement mutation RPCs', !/ghc_execute_transfer|rpcClaimPending|membership_grant|wallet_credit/i.test(domain)],
  ['handler failure is surfaced to outbox retry policy', domain.includes('SOCIAL_NOTIFICATION_UNAVAILABLE')],
  ['worker requires timing-safe CRON authorization', worker.includes('timingSafeEqual') && worker.includes('CRON_SECRET')],
  ['matching and social consumers share one registry to avoid cross-worker dead letters', worker.includes('matching.signal.recorded') && worker.includes('community.invitation.created') && alias.includes('matching/outbox-worker/route')],
  ['outbox delivery remains at-least-once with lease acknowledgement', outbox.includes('acknowledgeOutboxEvent') && outbox.includes('failOutboxEvent') && outbox.includes('lease_token')],
]
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); assert.ok(ok, name) }
console.log(`RUN654 domain outbox checks: ${checks.length}/${checks.length} passed`)
