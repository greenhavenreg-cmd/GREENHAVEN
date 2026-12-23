/**
 * Server-only policy for accepting a Pi Testnet Premium subscription proof.
 * This verifies the transaction envelope and operation evidence returned by
 * the pinned Pi Testnet Horizon endpoint. It does not trust client status.
 */
export const PI_TESTNET_PREMIUM_SERVICE = "631"
export const PI_TESTNET_PREMIUM_CONTRACT = "CCUF75B6W3HRJTJD6O7OXNI72HGJ7DERZ5MUNOMFMSK23ME5GUIKPFYV"

type HorizonTransactionProof = {
  hash?: unknown
  successful?: unknown
  source_account?: unknown
  created_at?: unknown
}
type HorizonOperationProof = Record<string, unknown>

function containsExact(value: unknown, target: string): boolean {
  if (value === target || value === Number(target)) return true
  if (Array.isArray(value)) return value.some((item) => containsExact(item, target))
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).some((item) => containsExact(item, target))
  }
  return false
}

function hasExactFunction(value: unknown, name: string): boolean {
  if (Array.isArray(value)) return value.some((item) => hasExactFunction(item, name))
  if (!value || typeof value !== "object") return false
  return Object.entries(value as Record<string, unknown>).some(([key, item]) =>
    (key === "function" && item === name) || hasExactFunction(item, name),
  )
}

export function verifyPiTestnetSubscriptionProof(input: {
  requestedHash: string
  walletAddress: string
  transaction: HorizonTransactionProof | null
  operations: HorizonOperationProof[]
  nowMs?: number
}): { ok: true; createdAtMs: number } | { ok: false; reason: "INVALID_REFERENCE" | "TRANSACTION_MISMATCH" | "SUBSCRIPTION_CALL_MISMATCH" | "TRANSACTION_TIME_INVALID" } {
  const hash = input.requestedHash.trim()
  const wallet = input.walletAddress.trim()
  if (!/^[a-fA-F0-9]{64}$/.test(hash) || !/^G[A-Z2-7]{55}$/.test(wallet)) {
    return { ok: false, reason: "INVALID_REFERENCE" }
  }
  const tx = input.transaction
  if (!tx || tx.successful !== true || typeof tx.hash !== "string" || tx.hash.toLowerCase() !== hash.toLowerCase() || tx.source_account !== wallet) {
    return { ok: false, reason: "TRANSACTION_MISMATCH" }
  }
  const invokeOperations = input.operations.filter((op) => op.type === "invoke_host_function")
  const matchingCall = invokeOperations.some((op) =>
    JSON.stringify(op).includes(PI_TESTNET_PREMIUM_CONTRACT) &&
    hasExactFunction(op, "subscribe") &&
    containsExact(op, PI_TESTNET_PREMIUM_SERVICE),
  )
  if (!matchingCall) return { ok: false, reason: "SUBSCRIPTION_CALL_MISMATCH" }
  const createdAtMs = Date.parse(String(tx.created_at || ""))
  const now = input.nowMs ?? Date.now()
  if (!Number.isFinite(createdAtMs) || createdAtMs > now + 5 * 60_000 || createdAtMs < now - 15 * 60_000) {
    return { ok: false, reason: "TRANSACTION_TIME_INVALID" }
  }
  return { ok: true, createdAtMs }
}
