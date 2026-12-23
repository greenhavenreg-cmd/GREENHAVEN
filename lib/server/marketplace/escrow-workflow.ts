/**
 * Phase 3 — Testnet marketplace escrow workflow policy prototype.
 *
 * This is a domain state machine, NOT custody, a smart contract, or a ledger.
 * It never transfers Pi, refunds a payment, changes an order, or releases funds.
 * Callers must persist transitions atomically and bind them to durable order /
 * payment-intent records before any later settlement integration.
 */
export type EscrowState =
  | "awaiting_payment"
  | "funds_held"
  | "in_fulfilment"
  | "delivered"
  | "disputed"
  | "release_eligible"
  | "refund_eligible"
  | "released"
  | "refunded"
  | "cancelled"

export type EscrowActor = "buyer" | "seller" | "moderator" | "system"
export type EscrowOutcome = "release_to_seller" | "refund_to_buyer"
export type EscrowEvidence = {
  id: string
  submittedBy: "buyer" | "seller"
  kind: "text" | "image" | "document" | "tracking" | "other"
  reference: string
  createdAt: number
}
export type EscrowCase = {
  id: string
  orderId: string
  buyerId: string
  sellerId: string
  currency: "PI"
  amount: number
  paymentIntentId: string
  paymentId: string
  txHash: string
  paymentVerified: boolean
  state: EscrowState
  createdAt: number
  updatedAt: number
  deliveryDueAt: number
  disputeDeadlineAt: number
  deliveredAt?: number
  buyerConfirmedAt?: number
  disputeOpenedAt?: number
  disputeReason?: string
  evidence: EscrowEvidence[]
  decision?: { outcome: EscrowOutcome; decidedBy: string; reason: string; decidedAt: number }
  audit: Array<{ at: number; action: string; actor: string; detail?: string }>
}
export type EscrowCommand =
  | { type: "payment_verified"; actor: "system"; paymentIntentId: string; paymentId: string; txHash: string }
  | { type: "seller_started_fulfilment"; actor: "seller" }
  | { type: "seller_marked_delivered"; actor: "seller" }
  | { type: "buyer_confirmed_receipt"; actor: "buyer" }
  | { type: "buyer_opened_dispute"; actor: "buyer"; reason: string }
  | { type: "seller_responded"; actor: "seller"; evidence: EscrowEvidence }
  | { type: "buyer_submitted_evidence"; actor: "buyer"; evidence: EscrowEvidence }
  | { type: "system_dispute_window_elapsed"; actor: "system"; now: number }
  | { type: "moderator_resolved"; actor: "moderator"; outcome: EscrowOutcome; moderatorId: string; reason: string; now: number }

export type EscrowTransition =
  | { ok: true; escrow: EscrowCase }
  | { ok: false; error: "ACTOR_NOT_AUTHORIZED" | "INVALID_STATE" | "INVALID_INPUT" | "PAYMENT_NOT_VERIFIED" | "DISPUTE_WINDOW_CLOSED" | "DISPUTE_WINDOW_OPEN" | "EVIDENCE_INVALID" }

function validEvidence(e: EscrowEvidence, actor: "buyer" | "seller"): boolean {
  return Boolean(e && typeof e.id === "string" && e.id.length >= 8 && e.id.length <= 128 &&
    e.submittedBy === actor && ["text", "image", "document", "tracking", "other"].includes(e.kind) &&
    typeof e.reference === "string" && e.reference.length > 0 && e.reference.length <= 512 &&
    !/[\u0000-\u001f]/.test(e.reference) && Number.isSafeInteger(e.createdAt) && e.createdAt > 0)
}
function validReason(reason: string): boolean {
  return typeof reason === "string" && reason.trim().length >= 10 && reason.trim().length <= 2000
}
function reject(error: Extract<EscrowTransition, {ok:false}>["error"]): EscrowTransition { return { ok: false, error } }
function next(current: EscrowCase, state: EscrowState, actor: EscrowActor, action: string, detail?: string, now = Date.now()): EscrowCase {
  return { ...current, state, updatedAt: now, audit: [...current.audit, { at: now, action, actor, detail }].slice(-200) }
}

/** Create only after a durable order and verified server-owned payment intent exist. */
export function createEscrowCase(input: {
  id: string; orderId: string; buyerId: string; sellerId: string; amount: number
  paymentIntentId: string; paymentId: string; txHash: string; deliveryDueAt: number; now?: number
}): EscrowCase {
  const now = input.now ?? Date.now()
  if (!Number.isSafeInteger(now) || now <= 0 ||
      !input.id || input.id.length > 128 || !input.orderId || input.orderId.length > 128 ||
      !input.buyerId || input.buyerId.length > 128 || !input.sellerId || input.sellerId.length > 128 || input.buyerId === input.sellerId ||
      !Number.isFinite(input.amount) || input.amount <= 0 || input.amount > Number.MAX_SAFE_INTEGER ||
      !input.paymentIntentId || input.paymentIntentId.length > 160 || !input.paymentId || input.paymentId.length > 160 ||
      typeof input.txHash !== "string" || !/^[a-f0-9]{64}$/i.test(input.txHash) ||
      !Number.isSafeInteger(input.deliveryDueAt) || input.deliveryDueAt <= now) {
    throw new Error("ESCROW_CASE_INVALID")
  }
  return {
    id: input.id, orderId: input.orderId, buyerId: input.buyerId, sellerId: input.sellerId,
    currency: "PI", amount: input.amount, paymentIntentId: input.paymentIntentId,
    paymentId: input.paymentId, txHash: input.txHash.toLowerCase(), paymentVerified: false,
    state: "awaiting_payment", createdAt: now, updatedAt: now, deliveryDueAt: input.deliveryDueAt,
    disputeDeadlineAt: 0, evidence: [], audit: [{ at: now, action: "CASE_CREATED", actor: "system" }],
  }
}

export function transitionEscrow(current: EscrowCase, command: EscrowCommand): EscrowTransition {
  const now = command.type === "system_dispute_window_elapsed" || command.type === "moderator_resolved" ? command.now : Date.now()
  if (!Number.isSafeInteger(now) || now <= 0 || now < current.updatedAt) return reject("INVALID_INPUT")
  switch (command.type) {
    case "payment_verified": {
      if (command.actor !== "system") return reject("ACTOR_NOT_AUTHORIZED")
      if (current.state !== "awaiting_payment") return reject("INVALID_STATE")
      if (typeof command.paymentIntentId !== "string" || command.paymentIntentId !== current.paymentIntentId ||
          typeof command.paymentId !== "string" || !command.paymentId || command.paymentId !== current.paymentId ||
          typeof command.txHash !== "string" || !/^[a-f0-9]{64}$/i.test(command.txHash) ||
          command.txHash.toLowerCase() !== current.txHash) return reject("PAYMENT_NOT_VERIFIED")
      return { ok: true, escrow: { ...next(current, "funds_held", "system", "PAYMENT_VERIFIED", command.paymentId, now), paymentVerified: true } }
    }
    case "seller_started_fulfilment":
      if (command.actor !== "seller") return reject("ACTOR_NOT_AUTHORIZED")
      if (current.state !== "funds_held" || !current.paymentVerified) return reject("PAYMENT_NOT_VERIFIED")
      return { ok: true, escrow: next(current, "in_fulfilment", "seller", "FULFILMENT_STARTED", undefined, now) }
    case "seller_marked_delivered":
      if (command.actor !== "seller") return reject("ACTOR_NOT_AUTHORIZED")
      if (current.state !== "in_fulfilment") return reject("INVALID_STATE")
      return { ok: true, escrow: { ...next(current, "delivered", "seller", "DELIVERY_MARKED", undefined, now), deliveredAt: now, disputeDeadlineAt: now + 7 * 24 * 60 * 60 * 1000 } }
    case "buyer_confirmed_receipt":
      if (command.actor !== "buyer") return reject("ACTOR_NOT_AUTHORIZED")
      if (current.state !== "delivered" || !current.paymentVerified) return reject("INVALID_STATE")
      return { ok: true, escrow: { ...next(current, "release_eligible", "buyer", "RECEIPT_CONFIRMED", undefined, now), buyerConfirmedAt: now } }
    case "buyer_opened_dispute":
      if (command.actor !== "buyer") return reject("ACTOR_NOT_AUTHORIZED")
      if (current.state !== "delivered" && current.state !== "in_fulfilment") return reject("INVALID_STATE")
      if (current.state === "delivered" && current.disputeDeadlineAt && now > current.disputeDeadlineAt) return reject("DISPUTE_WINDOW_CLOSED")
      if (!validReason(command.reason)) return reject("INVALID_INPUT")
      return { ok: true, escrow: { ...next(current, "disputed", "buyer", "DISPUTE_OPENED", command.reason.trim(), now), disputeOpenedAt: now, disputeReason: command.reason.trim() } }
    case "seller_responded":
    case "buyer_submitted_evidence": {
      const expected = command.type === "seller_responded" ? "seller" : "buyer"
      if (command.actor !== expected) return reject("ACTOR_NOT_AUTHORIZED")
      if (current.state !== "disputed") return reject("INVALID_STATE")
      if (!validEvidence(command.evidence, expected) || current.evidence.length >= 100) return reject("EVIDENCE_INVALID")
      const priorEvidence = current.evidence.find(e => e.id === command.evidence.id)
      if (priorEvidence) {
        const exactRetry = priorEvidence.submittedBy === command.evidence.submittedBy &&
          priorEvidence.kind === command.evidence.kind &&
          priorEvidence.reference === command.evidence.reference &&
          priorEvidence.createdAt === command.evidence.createdAt
        return exactRetry ? { ok: true, escrow: current } : reject("EVIDENCE_INVALID")
      }
      return { ok: true, escrow: { ...next(current, current.state, expected, "EVIDENCE_ADDED", command.evidence.id, now), evidence: [...current.evidence, command.evidence].slice(-100) } }
    }
    case "system_dispute_window_elapsed":
      if (command.actor !== "system") return reject("ACTOR_NOT_AUTHORIZED")
      if (current.state !== "delivered" || !current.paymentVerified) return reject("INVALID_STATE")
      if (now < current.disputeDeadlineAt) return reject("DISPUTE_WINDOW_OPEN")
      return { ok: true, escrow: next(current, "release_eligible", "system", "DISPUTE_WINDOW_ELAPSED", undefined, now) }
    case "moderator_resolved":
      if (command.actor !== "moderator") return reject("ACTOR_NOT_AUTHORIZED")
      if (current.state !== "disputed" || !current.paymentVerified) return reject("INVALID_STATE")
      if ((command.outcome !== "release_to_seller" && command.outcome !== "refund_to_buyer") ||
          !command.moderatorId || command.moderatorId.length > 128 ||
          command.moderatorId === current.buyerId || command.moderatorId === current.sellerId || !validReason(command.reason)) return reject("INVALID_INPUT")
      return { ok: true, escrow: {
        ...next(current, command.outcome === "release_to_seller" ? "release_eligible" : "refund_eligible", "moderator", "DISPUTE_RESOLVED", command.reason.trim(), now),
        decision: { outcome: command.outcome, decidedBy: command.moderatorId, reason: command.reason.trim(), decidedAt: now },
      } }
  }
}

/** Settlement is intentionally a separate, not-yet-implemented, dual-control operation. */
export function settlementReadiness(escrow: EscrowCase): { eligible: boolean; action: "release" | "refund" | null; reason: string } {
  if (!escrow.paymentVerified) return { eligible: false, action: null, reason: "PAYMENT_NOT_VERIFIED" }
  if (escrow.state === "release_eligible") return { eligible: true, action: "release", reason: "AWAITING_SEPARATE_AUTHORIZED_SETTLEMENT" }
  if (escrow.state === "refund_eligible") return { eligible: true, action: "refund", reason: "AWAITING_SEPARATE_AUTHORIZED_SETTLEMENT" }
  return { eligible: false, action: null, reason: escrow.state === "disputed" ? "DISPUTE_FREEZE_ACTIVE" : "NOT_SETTLEMENT_ELIGIBLE" }
}
