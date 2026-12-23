/**
 * Phase 2 — deterministic event reconciliation rules.
 * Persistence/worker scheduling is intentionally supplied by the caller; this
 * module never grants an entitlement or settles an order by itself.
 */
import type { RpcTransaction } from "./rpc-adapter"
import { isSuccessfulPiTestnetTransaction } from "./rpc-adapter"

export type ReconciliationDecision =
  | { state: "verified"; txHash: string; ledger: number }
  | { state: "pending"; reason: "not_found" | "not_final" }
  | { state: "failed"; reason: "chain_failed" | "hash_mismatch" | "invalid_ledger" }

export function reconcilePiTestnetTransaction(input: {
  requestedHash: string
  transaction: RpcTransaction | null
}): ReconciliationDecision {
  const hash = String(input.requestedHash || "").trim().toLowerCase()
  if (!/^[a-f0-9]{64}$/.test(hash)) return { state: "failed", reason: "hash_mismatch" }
  const tx = input.transaction
  if (!tx || tx.status === "NOT_FOUND") return { state: "pending", reason: "not_found" }
  if (tx.status === "FAILED") return { state: "failed", reason: "chain_failed" }
  if (tx.status !== "SUCCESS") return { state: "pending", reason: "not_final" }
  if (!isSuccessfulPiTestnetTransaction(tx, hash)) return { state: "failed", reason: "hash_mismatch" }
  const ledger = Number(tx.ledger)
  if (!Number.isSafeInteger(ledger) || ledger <= 0) return { state: "failed", reason: "invalid_ledger" }
  return { state: "verified", txHash: hash, ledger }
}

/** Stable idempotency key for inbox/outbox consumers; never derive it from mutable payload fields. */
export function piTestnetEventKey(network: "Pi Testnet", txHash: string, eventType: string): string {
  const hash = String(txHash || "").trim().toLowerCase()
  const type = String(eventType || "").trim().toLowerCase()
  if (network !== "Pi Testnet" || !/^[a-f0-9]{64}$/.test(hash) || !/^[a-z0-9._:-]{1,80}$/.test(type)) {
    throw new Error("PI_TESTNET_EVENT_KEY_INVALID")
  }
  return `pi-testnet:${hash}:${type}`
}
