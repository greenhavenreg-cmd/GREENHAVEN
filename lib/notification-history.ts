export type NotificationHistoryCursor = { beforeCreatedAt: string; beforeId: string } | null

/**
 * Builds a stable keyset cursor while preserving the database timestamp string
 * exactly (including sub-millisecond precision). Numeric client timestamps are
 * supported only as a fallback for in-memory notification rows.
 */
export function makeNotificationHistoryCursor(
  row: Record<string, unknown> | undefined,
  timestampKey: string,
): NotificationHistoryCursor {
  if (!row || typeof row.id !== "string" || !row.id) return null
  const raw = row[timestampKey] ?? row.cursorCreatedAt ?? row.cursorPublishedAt ?? row.createdAt ?? row.publishedAt
  const exactTimestamp = typeof raw === "string"
    ? raw
    : typeof raw === "number" && Number.isFinite(raw) ? new Date(raw).toISOString() : ""
  if (!exactTimestamp || !Number.isFinite(Date.parse(exactTimestamp))) return null
  return { beforeCreatedAt: exactTimestamp, beforeId: row.id }
}
