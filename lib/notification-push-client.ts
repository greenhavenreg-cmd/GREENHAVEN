"use client"

import type { PushCategoryPreferences } from "@/lib/notification-push-contract"

function base64UrlToBytes(value: string): Uint8Array {
  const padded = value + "=".repeat((4 - value.length % 4) % 4)
  const raw = atob(padded.replace(/-/g, "+").replace(/_/g, "/"))
  return Uint8Array.from(raw, (character) => character.charCodeAt(0))
}

function getDeviceId(userId: string): string {
  const key = `ghc_push_device:${encodeURIComponent(userId)}`
  try {
    const existing = localStorage.getItem(key)
    if (existing && /^[A-Za-z0-9_-]{20,100}$/.test(existing)) return existing
    const bytes = crypto.getRandomValues(new Uint8Array(24))
    const created = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")
    localStorage.setItem(key, created)
    return created
  } catch {
    throw new Error("DEVICE_STORAGE_UNAVAILABLE")
  }
}


export async function getRemotePushDeviceStatus(
  authHeaders: Record<string, string>,
  userId: string,
): Promise<{ ok: boolean; enabled: boolean; error?: string }> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return { ok: false, enabled: false, error: "PUSH_UNSUPPORTED" }
  try {
    const response = await fetch("/api/notifications/push/subscriptions", {
      method: "GET", credentials: "include", cache: "no-store", headers: { Accept: "application/json", ...authHeaders },
    })
    const result = await response.json().catch(() => null)
    if (!response.ok || result?.ok !== true || !Array.isArray(result.activeDevices)) return { ok: false, enabled: false, error: result?.error || "PUSH_STATUS_UNAVAILABLE" }
    const id = getDeviceId(userId)
    const serverActive = result.activeDevices.some((device: { deviceId?: unknown }) => device?.deviceId === id)
    const registration = await navigator.serviceWorker.getRegistration("/")
    const currentSubscription = await registration?.pushManager.getSubscription()
    if (serverActive && !currentSubscription) {
      await fetch("/api/notifications/push/subscriptions", {
        method: "DELETE", credentials: "include", headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ deviceId: id, revokeDevice: true }),
      })
      return { ok: true, enabled: false }
    }
    if (!serverActive && currentSubscription) {
      const released = await fetch("/api/notifications/push/subscriptions", {
        method: "DELETE", credentials: "include", headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ endpoint: currentSubscription.endpoint, releaseCurrentDevice: true }),
      })
      const releaseResult = await released.json().catch(() => null)
      if (released.ok && releaseResult?.ok === true) await currentSubscription.unsubscribe().catch(() => false)
    }
    return { ok: true, enabled: serverActive && Boolean(currentSubscription) }
  } catch { return { ok: false, enabled: false, error: "PUSH_STATUS_UNAVAILABLE" } }
}

/** Call only from an explicit user gesture; server registration is confirmed before success is reported. */
export async function registerRemotePushForCurrentDevice(
  authHeaders: Record<string, string>,
  userId: string,
  categoryPreferences: PushCategoryPreferences,
): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return { ok: false, error: "PUSH_UNSUPPORTED" }
  }
  if (Notification.permission !== "granted") return { ok: false, error: "NOTIFICATION_PERMISSION_REQUIRED" }
  const configResponse = await fetch("/api/notifications/push/config", { cache: "no-store" })
  const config = await configResponse.json().catch(() => null)
  if (!configResponse.ok || !config?.publicKey || config?.remoteDeliveryEnabled !== true) {
    return { ok: false, error: "REMOTE_PUSH_NOT_ENABLED" }
  }
  await navigator.serviceWorker.register("/sw.js", { scope: "/" })
  const ready = await navigator.serviceWorker.ready
  const existingSubscription = await ready.pushManager.getSubscription()
  const subscription = existingSubscription || await ready.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: base64UrlToBytes(String(config.publicKey)).buffer as ArrayBuffer,
  })
  const response = await fetch("/api/notifications/push/subscriptions", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...authHeaders },
    body: JSON.stringify({ subscription: subscription.toJSON(), deviceId: getDeviceId(userId), categoryPreferences }),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || result?.ok !== true) {
    // A failed server upsert must not revoke a subscription that was already
    // active on this device before the user attempted to re-register it.
    if (!existingSubscription) await subscription.unsubscribe().catch(() => false)
    return { ok: false, error: result?.error || "PUSH_SUBSCRIPTION_SAVE_FAILED" }
  }
  return { ok: true }
}

export async function revokeRemotePushForCurrentDevice(
  authHeaders: Record<string, string>,
  userId: string,
): Promise<{ ok: boolean; error?: string }> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return { ok: false, error: "PUSH_UNSUPPORTED" }
  try {
    const registration = await navigator.serviceWorker.getRegistration("/")
    const subscription = await registration?.pushManager.getSubscription()
    if (!subscription) {
      const response = await fetch("/api/notifications/push/subscriptions", {
        method: "DELETE", credentials: "include", headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ deviceId: getDeviceId(userId), revokeDevice: true }),
      })
      const result = await response.json().catch(() => null)
      return { ok: response.ok && result?.ok === true, error: result?.error || undefined }
    }
    const endpoint = subscription.endpoint
    const response = await fetch("/api/notifications/push/subscriptions", {
      method: "DELETE",
      credentials: "include",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({ endpoint, deviceId: getDeviceId(userId) }),
    })
    const result = await response.json().catch(() => null)
    if (!response.ok || result?.ok !== true) return { ok: false, error: result?.error || "PUSH_REVOKE_FAILED" }
    // Server revocation is authoritative; local unsubscribe is best-effort after it.
    await subscription.unsubscribe().catch(() => false)
    return { ok: true }
  } catch { return { ok: false, error: "PUSH_REVOKE_FAILED" } }
}
