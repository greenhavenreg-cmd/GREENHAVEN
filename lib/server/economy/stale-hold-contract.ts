/** Runtime validators for the privileged stale-hold maintenance RPC boundary. */
export type JsonRecord = Record<string, unknown>

export function isJsonRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

export function jsonRecordArray(value: unknown): JsonRecord[] {
  return Array.isArray(value) ? value.filter(isJsonRecord) : []
}

export function boundedString(value: unknown, maxLength = 256): string | null {
  if (typeof value !== "string") return null
  const normalized = value.trim()
  return normalized.length > 0 && normalized.length <= maxLength ? normalized : null
}

/** Atomic-unit values must remain exact safe integers; never coerce malformed values. */
export function safeAtomicInteger(value: unknown): number | undefined {
  if (typeof value !== "number" && typeof value !== "string") return undefined
  if (typeof value === "string" && !/^\d{1,16}$/.test(value.trim())) return undefined
  const parsed = typeof value === "number" ? value : Number(value.trim())
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined
}
