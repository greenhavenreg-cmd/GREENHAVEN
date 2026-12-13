/**
 * Narrow event bridge between economy notification persistence and the optional
 * process-local store. Keeps notifications independent from the store module so
 * the authoritative store can safely depend on request-notification adapters.
 */
export type GhcStoreEvent = {
  userId: string
  type: string
  payload: unknown
  referenceId?: string
}

type GhcStoreEventSink = (event: GhcStoreEvent) => void
let sink: GhcStoreEventSink | null = null

export function registerGhcStoreEventSink(next: GhcStoreEventSink | null): void {
  sink = next
}

export function publishGhcStoreEvent(event: GhcStoreEvent): void {
  try {
    sink?.(event)
  } catch {
    // Notification persistence must not fail because the optional memory event mirror failed.
  }
}
