export type PushFailureOutcome = "gone" | "retry" | "failed"

const TRANSIENT_NETWORK_CODES = new Set([
  "ECONNRESET",
  "ETIMEDOUT",
  "ECONNREFUSED",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EAI_AGAIN",
  "ENOTFOUND",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
])

/**
 * Classify provider failures without retrying deterministic local corruption.
 * Only provider throttling/server failures and recognizable network faults retry.
 */
export function classifyPushFailure(error: unknown): PushFailureOutcome {
  const statusValue = error && typeof error === "object"
    ? (error as { statusCode?: unknown; status?: unknown }).statusCode
      ?? (error as { status?: unknown }).status
    : null
  const status = Number(statusValue)
  if (Number.isInteger(status) && status >= 100 && status <= 599) {
    if (status === 404 || status === 410) return "gone"
    if (status === 408 || status === 425 || status === 429 || status >= 500) return "retry"
    return "failed"
  }

  if (!error || typeof error !== "object") return "failed"
  const value = error as { name?: unknown; code?: unknown }
  const name = typeof value.name === "string" ? value.name : ""
  const code = typeof value.code === "string" ? value.code : ""
  if (name === "AbortError" || name === "TimeoutError" || TRANSIENT_NETWORK_CODES.has(code)) return "retry"
  return "failed"
}
