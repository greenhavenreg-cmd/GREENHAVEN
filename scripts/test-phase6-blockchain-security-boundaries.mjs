import assert from "node:assert/strict"
import {
  createEscrowCase,
  transitionEscrow,
  settlementReadiness,
} from "../lib/server/marketplace/escrow-workflow.ts"

const now = Date.now()
const txHash = "a".repeat(64)
const base = createEscrowCase({
  id: "escrow-0001", orderId: "order-0001", buyerId: "buyer-1", sellerId: "seller-1",
  amount: 12.5, paymentIntentId: "intent-1", paymentId: "pi-payment-1",
  txHash, deliveryDueAt: now + 2 * 86400_000, now,
})
assert.equal(base.state, "awaiting_payment")
assert.throws(() => createEscrowCase({
  id: "bad", orderId: "same", buyerId: "same", sellerId: "same", amount: 1,
  paymentIntentId: "intent", paymentId: "payment", txHash, deliveryDueAt: now + 1000, now,
}), /ESCROW_CASE_INVALID/)

const wrongPayment = transitionEscrow(base, {
  type: "payment_verified", actor: "system", paymentIntentId: "intent-other",
  paymentId: "pi-payment-1", txHash,
})
assert.deepEqual(wrongPayment, { ok: false, error: "PAYMENT_NOT_VERIFIED" })
const malformedPaymentProof = transitionEscrow(base, {
  type: "payment_verified", actor: "system", paymentIntentId: "intent-1",
  paymentId: "pi-payment-1", txHash: null,
})
assert.deepEqual(malformedPaymentProof, { ok: false, error: "PAYMENT_NOT_VERIFIED" })
const paid = transitionEscrow(base, {
  type: "payment_verified", actor: "system", paymentIntentId: "intent-1",
  paymentId: "pi-payment-1", txHash,
})
assert.equal(paid.ok, true)
if (!paid.ok) throw new Error("payment verification should pass")
assert.equal(paid.escrow.state, "funds_held")
assert.equal(settlementReadiness(paid.escrow).eligible, false)

assert.deepEqual(transitionEscrow(paid.escrow, { type: "seller_started_fulfilment", actor: "buyer" }), {
  ok: false, error: "ACTOR_NOT_AUTHORIZED",
})
const fulfilment = transitionEscrow(paid.escrow, { type: "seller_started_fulfilment", actor: "seller" })
assert.equal(fulfilment.ok, true)
if (!fulfilment.ok) throw new Error("seller fulfilment should pass")
const delivered = transitionEscrow(fulfilment.escrow, { type: "seller_marked_delivered", actor: "seller" })
assert.equal(delivered.ok, true)
if (!delivered.ok) throw new Error("delivery should pass")

const dispute = transitionEscrow(delivered.escrow, {
  type: "buyer_opened_dispute", actor: "buyer", reason: "The delivered item does not match the listing.",
})
assert.equal(dispute.ok, true)
if (!dispute.ok) throw new Error("buyer dispute should pass")
assert.equal(dispute.escrow.state, "disputed")
assert.deepEqual(settlementReadiness(dispute.escrow), {
  eligible: false, action: null, reason: "DISPUTE_FREEZE_ACTIVE",
})
const evidence = {
  id: "evidence-0001", submittedBy: "seller", kind: "tracking",
  reference: "tracking:carrier-123", createdAt: Date.now(),
}
const evidenceAdded = transitionEscrow(dispute.escrow, {
  type: "seller_responded", actor: "seller", evidence,
})
assert.equal(evidenceAdded.ok, true)
if (!evidenceAdded.ok) throw new Error("seller evidence should be accepted")
const evidenceRetry = transitionEscrow(evidenceAdded.escrow, {
  type: "seller_responded", actor: "seller", evidence,
})
assert.equal(evidenceRetry.ok, true)
if (!evidenceRetry.ok) throw new Error("exact evidence retry should be idempotent")
assert.equal(evidenceRetry.escrow.evidence.length, 1)
const evidenceCollision = transitionEscrow(evidenceAdded.escrow, {
  type: "seller_responded", actor: "seller", evidence: { ...evidence, reference: "tracking:tampered" },
})
assert.deepEqual(evidenceCollision, { ok: false, error: "EVIDENCE_INVALID" })
const staleDecision = transitionEscrow(evidenceAdded.escrow, {
  type: "moderator_resolved", actor: "moderator", moderatorId: "independent-moderator",
  outcome: "release_to_seller", reason: "Reviewed the case and evidence.",
  now: evidenceAdded.escrow.updatedAt - 1,
})
assert.deepEqual(staleDecision, { ok: false, error: "INVALID_INPUT" })
const selfDecision = transitionEscrow(evidenceAdded.escrow, {
  type: "moderator_resolved", actor: "moderator", moderatorId: "buyer-1",
  outcome: "release_to_seller", reason: "Reviewed the case and evidence.", now: Date.now() + 1000,
})
assert.deepEqual(selfDecision, { ok: false, error: "INVALID_INPUT" })
const malformedOutcome = transitionEscrow(evidenceAdded.escrow, {
  type: "moderator_resolved", actor: "moderator", moderatorId: "independent-moderator",
  outcome: "release_to_unknown", reason: "Invalid outcome must be rejected.", now: Date.now() + 1500,
})
assert.deepEqual(malformedOutcome, { ok: false, error: "INVALID_INPUT" })
const decision = transitionEscrow(evidenceAdded.escrow, {
  type: "moderator_resolved", actor: "moderator", moderatorId: "independent-moderator",
  outcome: "refund_to_buyer", reason: "Evidence supports the buyer's dispute.", now: Date.now() + 2000,
})
assert.equal(decision.ok, true)
if (!decision.ok) throw new Error("independent moderator decision should pass")
assert.equal(decision.escrow.state, "refund_eligible")
assert.deepEqual(settlementReadiness(decision.escrow), {
  eligible: true, action: "refund", reason: "AWAITING_SEPARATE_AUTHORIZED_SETTLEMENT",
})
assert.equal(decision.escrow.state === "refunded", false)
assert.equal(decision.escrow.audit.at(-1)?.action, "DISPUTE_RESOLVED")
console.log("Phase 6 escrow security-boundary regression: authorization, evidence idempotency, timestamp and settlement-boundary assertions passed.")
