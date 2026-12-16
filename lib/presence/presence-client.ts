"use client"

export type UserPresenceSnapshot = {
  userId: string
  online: boolean
  lastSeenAt: number | null
}

type Listener = (snapshot: UserPresenceSnapshot | null) => void
type CacheEntry = { value: UserPresenceSnapshot | null; expiresAt: number }

const cache = new Map<string, CacheEntry>()
const pending = new Map<string, Set<Listener>>()
let flushTimer: ReturnType<typeof setTimeout> | null = null
let inFlight = false

function notify(userId: string, value: UserPresenceSnapshot | null, ttlMs: number) {
  cache.set(userId, { value, expiresAt: Date.now() + ttlMs })
  const listeners = pending.get(userId)
  pending.delete(userId)
  listeners?.forEach((listener) => listener(value))
}

async function flush() {
  flushTimer = null
  if (inFlight || pending.size === 0) return
  inFlight = true
  const ids = Array.from(pending.keys()).slice(0, 50)
  try {
    const response = await fetch("/api/social/presence", {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userIds: ids }),
    })
    if (!response.ok) throw new Error("PRESENCE_UNAVAILABLE")
    const payload = await response.json() as { ok?: boolean; presence?: Array<{ userId?: string; online?: boolean; lastSeenAt?: number | null }> }
    if (!payload.ok || !Array.isArray(payload.presence)) throw new Error("PRESENCE_UNAVAILABLE")
    const byId = new Map<string, UserPresenceSnapshot>()
    for (const row of payload.presence) {
      const userId = String(row.userId || "")
      if (!ids.includes(userId)) continue
      byId.set(userId, {
        userId,
        online: row.online === true,
        lastSeenAt: typeof row.lastSeenAt === "number" && Number.isFinite(row.lastSeenAt) ? row.lastSeenAt : null,
      })
    }
    for (const id of ids) notify(id, byId.get(id) || null, 45_000)
  } catch {
    // Do not turn a transient network failure into an "offline" assertion.
    for (const id of ids) {
      const listeners = pending.get(id)
      pending.delete(id)
      listeners?.forEach((listener) => listener(null))
    }
  } finally {
    inFlight = false
    if (pending.size && !flushTimer) flushTimer = setTimeout(() => void flush(), 0)
  }
}

export function subscribeUserPresence(userId: string, listener: Listener): () => void {
  const id = String(userId || "").trim()
  if (!id) return () => {}
  const cached = cache.get(id)
  if (cached && cached.expiresAt > Date.now()) {
    listener(cached.value)
    return () => {}
  }
  const listeners = pending.get(id) || new Set<Listener>()
  listeners.add(listener)
  pending.set(id, listeners)
  if (!flushTimer && !inFlight) flushTimer = setTimeout(() => void flush(), 0)
  return () => {
    const current = pending.get(id)
    current?.delete(listener)
    if (current?.size === 0) pending.delete(id)
  }
}
