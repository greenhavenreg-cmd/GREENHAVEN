/** Durable source health for the notification centre. Never infer a successful
 * empty inbox from a failed source read. */
export type NotificationSourceHealth = Readonly<{
  unified: boolean
  social: boolean
  economy: boolean
  announcements: boolean
}>

export type NotificationSourceSummary = Readonly<{
  available: number
  total: 4
  failed: readonly (keyof NotificationSourceHealth)[]
  state: "healthy" | "partial" | "unavailable"
}>

export function summarizeNotificationSources(
  health: NotificationSourceHealth,
): NotificationSourceSummary {
  const keys = ["unified", "social", "economy", "announcements"] as const
  const failed = keys.filter((key) => health[key] !== true)
  const available = keys.length - failed.length
  return {
    available,
    total: keys.length,
    failed,
    state: available === 0 ? "unavailable" : failed.length === 0 ? "healthy" : "partial",
  }
}
