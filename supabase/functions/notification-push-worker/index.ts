import webpush from "web-push"
import { decodeBase64Url, decryptEnvelope, encodeBase64Url, validateVapidPair } from "./crypto.ts"
import { classifyPushFailure } from "./delivery-policy.ts"

const encoder = new TextEncoder()
const MAX_BATCH = 20
const ALLOWED_PUSH_HOSTS = new Set([
  "fcm.googleapis.com",
  "push.services.mozilla.com",
  "updates.push.services.mozilla.com",
  "notify.windows.com",
  "push.apple.com",
])

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  })
}

async function safeEqual(a: string, b: string): Promise<boolean> {
  // Compare fixed-size digests so secret length and content do not control the
  // comparison loop. Hashing is asynchronous and supported by the Deno runtime.
  const [left, right] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ])
  const leftBytes = new Uint8Array(left)
  const rightBytes = new Uint8Array(right)
  let difference = 0
  for (let index = 0; index < leftBytes.length; index++) difference |= leftBytes[index] ^ rightBytes[index]
  return difference === 0
}

async function readBoundedRequestText(request: Request, maxBytes: number): Promise<
  | { ok: true; text: string }
  | { ok: false; error: "REQUEST_TOO_LARGE" | "INVALID_BODY" }
> {
  const declaredLength = request.headers.get("content-length")
  if (declaredLength !== null && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > maxBytes)) {
    return { ok: false, error: "REQUEST_TOO_LARGE" }
  }
  if (!request.body) return { ok: true, text: "" }
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    while (true) {
      const part = await reader.read()
      if (part.done) break
      total += part.value.byteLength
      if (total > maxBytes) {
        await reader.cancel("request body exceeds configured limit").catch(() => undefined)
        return { ok: false, error: "REQUEST_TOO_LARGE" }
      }
      chunks.push(part.value)
    }
  } catch {
    return { ok: false, error: "INVALID_BODY" }
  } finally {
    reader.releaseLock()
  }
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength }
  try { return { ok: true, text: new TextDecoder("utf-8", { fatal: true }).decode(bytes) } }
  catch { return { ok: false, error: "INVALID_BODY" } }
}

function validateEndpoint(value: string): boolean {
  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase()
    return url.protocol === "https:" && !url.username && !url.password && !url.hash
      && (!url.port || url.port === "443")
      && (ALLOWED_PUSH_HOSTS.has(host) || host.endsWith(".notify.windows.com") || host.endsWith(".push.apple.com"))
      && !host.includes("..")
  } catch { return false }
}

async function rpc(name: string, body: Record<string, unknown>, supabaseUrl: string, serviceKey: string) {
  const response = await fetch(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12_000),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(`PUSH_RPC_${response.status}`)
  return data
}

function errorStatus(error: unknown): number | null {
  if (!error || typeof error !== "object") return null
  const value = (error as { statusCode?: unknown; status?: unknown }).statusCode
    ?? (error as { status?: unknown }).status
  const status = Number(value)
  return Number.isInteger(status) && status >= 100 && status <= 599 ? status : null
}

function retryAfterSeconds(error: unknown): number {
  if (!error || typeof error !== "object") return 60
  const headers = (error as { headers?: unknown }).headers as Record<string, unknown> | Headers | undefined
  const raw = headers instanceof Headers ? headers.get("retry-after") : headers?.["retry-after"] ?? headers?.["Retry-After"]
  if (typeof raw !== "string" && typeof raw !== "number") return 60
  const numeric = Number(raw)
  const seconds = Number.isFinite(numeric) ? numeric : Math.ceil((Date.parse(String(raw)) - Date.now()) / 1000)
  return Number.isFinite(seconds) ? Math.min(21_600, Math.max(30, Math.floor(seconds))) : 60
}

Deno.serve(async (request) => {
  if (request.method !== "POST" && request.method !== "GET") return json({ ok: false, error: "METHOD_NOT_ALLOWED" }, 405)
  const expectedSecret = Deno.env.get("NOTIFICATION_PUSH_WORKER_SECRET") || ""
  const authorization = request.headers.get("authorization") || ""
  const bearerMatch = authorization.match(/^Bearer\s+([^\s]{32,256})$/i)
  const suppliedSecret = bearerMatch?.[1] || ""
  const expectedSecretBytes = encoder.encode(expectedSecret).byteLength
  if (expectedSecretBytes < 32 || expectedSecretBytes > 256 || !await safeEqual(suppliedSecret, expectedSecret)) {
    return json({ ok: false, error: "UNAUTHORIZED" }, 401)
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || ""
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || ""
  const encryptionKey = Deno.env.get("WEB_PUSH_SUBSCRIPTION_ENCRYPTION_KEY") || ""
  const publicKey = Deno.env.get("WEB_PUSH_VAPID_PUBLIC_KEY") || ""
  const privateKey = Deno.env.get("WEB_PUSH_VAPID_PRIVATE_KEY") || ""
  const subject = Deno.env.get("WEB_PUSH_VAPID_SUBJECT") || ""
  if (!supabaseUrl || !serviceKey || !publicKey || !privateKey || !subject
    || Deno.env.get("WEB_PUSH_SENDER_ENABLED") !== "true") {
    return json({ ok: false, error: "PUSH_WORKER_CONFIGURATION_INCOMPLETE" }, 503)
  }

  let keyBytes: Uint8Array
  try { keyBytes = decodeBase64Url(encryptionKey) } catch { return json({ ok: false, error: "PUSH_ENCRYPTION_KEY_INVALID" }, 503) }
  if (keyBytes.length !== 32) return json({ ok: false, error: "PUSH_ENCRYPTION_KEY_INVALID" }, 503)
  if (!(await validateVapidPair(publicKey, privateKey))) return json({ ok: false, error: "PUSH_VAPID_KEYPAIR_INVALID" }, 503)
  try { webpush.setVapidDetails(subject, publicKey, privateKey) }
  catch { return json({ ok: false, error: "PUSH_VAPID_CONFIGURATION_INVALID" }, 503) }
  if (request.method === "GET") {
    let status: { ok?: boolean; lastWorkerRunAt?: string | null; workerVersion?: string | null }
    try { status = await rpc("gh_notification_push_outbox_status", {}, supabaseUrl, serviceKey) }
    catch { return json({ ok: false, error: "PUSH_WORKER_STATUS_UNAVAILABLE" }, 503) }
    if (status?.ok !== true) return json({ ok: false, error: "PUSH_WORKER_STATUS_UNAVAILABLE" }, 503)
    const lastWorkerRunAt = status.lastWorkerRunAt || null
    const lastWorkerRunMs = lastWorkerRunAt ? Date.parse(lastWorkerRunAt) : NaN
    const schedulerActive = Number.isFinite(lastWorkerRunMs) && Date.now() - lastWorkerRunMs >= -60_000 && Date.now() - lastWorkerRunMs <= 5 * 60_000
    const fingerprint = encodeBase64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", keyBytes)))
    return json({ ok: true, ready: true, schedulerActive, lastWorkerRunAt, workerVersion: status.workerVersion || null, publicKey, encryptionKeyFingerprint: fingerprint })
  }

  let limit = 25
  const boundedBody = await readBoundedRequestText(request, 2048)
  if (!boundedBody.ok) {
    return json({ ok: false, error: boundedBody.error }, boundedBody.error === "REQUEST_TOO_LARGE" ? 413 : 400)
  }
  try {
    if (boundedBody.text) {
      const parsed = JSON.parse(boundedBody.text)
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return json({ ok: false, error: "INVALID_BODY" }, 400)
      if (parsed.limit !== undefined) limit = Number(parsed.limit)
    }
  } catch { return json({ ok: false, error: "INVALID_BODY" }, 400) }
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_BATCH) return json({ ok: false, error: "INVALID_LIMIT" }, 400)

  let heartbeat: { ok?: boolean }
  try {
    heartbeat = await rpc("gh_notification_push_worker_heartbeat", { p_worker_version: "run566" }, supabaseUrl, serviceKey)
  } catch {
    return json({ ok: false, error: "PUSH_WORKER_HEARTBEAT_FAILED" }, 503)
  }
  if (heartbeat?.ok !== true) return json({ ok: false, error: "PUSH_WORKER_HEARTBEAT_REJECTED" }, 503)

  let cleanup: { ok?: boolean; expired?: number }
  try {
    cleanup = await rpc("gh_notification_push_subscriptions_cleanup_expired", { p_limit: 200 }, supabaseUrl, serviceKey)
  } catch {
    return json({ ok: false, error: "PUSH_SUBSCRIPTION_CLEANUP_FAILED" }, 503)
  }
  if (cleanup?.ok !== true) return json({ ok: false, error: "PUSH_SUBSCRIPTION_CLEANUP_REJECTED" }, 503)

  let claimed: { ok?: boolean; items?: Array<Record<string, unknown>> }
  try {
    claimed = await rpc("gh_notification_push_outbox_claim", { p_limit: limit }, supabaseUrl, serviceKey)
  } catch {
    return json({ ok: false, error: "PUSH_OUTBOX_CLAIM_FAILED" }, 503)
  }
  if (claimed?.ok !== true || !Array.isArray(claimed.items)) return json({ ok: false, error: "PUSH_OUTBOX_INVALID_RESPONSE" }, 503)

  const summary = { ok: true, expiredSubscriptionsCleaned: Number(cleanup.expired) || 0, claimed: claimed.items.length, accepted: 0, retried: 0, expired: 0, failed: 0, completionErrors: 0 }
  const processItem = async (item: Record<string, unknown>) => {
    const outboxId = String(item.outboxId || "")
    const attemptNumber = Number(item.attemptNumber)
    let outcome: "accepted" | "retry" | "gone" | "failed" = "failed"
    let providerStatus: number | null = null
    let errorCode = ""
    let retryAfter = 60
    try {
      if (!/^[0-9a-f-]{36}$/i.test(outboxId) || !Number.isInteger(attemptNumber) || attemptNumber < 1) {
        throw new Error("INVALID_OUTBOX_ITEM")
      }
      if (item.encryptionVersion !== "v1") throw new Error("PUSH_ENCRYPTION_VERSION_UNSUPPORTED")
      const endpoint = await decryptEnvelope(String(item.endpointCiphertext || ""), keyBytes)
      const p256dh = await decryptEnvelope(String(item.p256dhCiphertext || ""), keyBytes)
      const auth = await decryptEnvelope(String(item.authCiphertext || ""), keyBytes)
      if (!validateEndpoint(endpoint) || !/^[A-Za-z0-9_-]{40,256}$/.test(p256dh) || !/^[A-Za-z0-9_-]{16,128}$/.test(auth)) {
        throw new Error("PUSH_SUBSCRIPTION_INVALID")
      }
      const tagValue = (item.payload && typeof item.payload === "object")
        ? String((item.payload as Record<string, unknown>).tag || "") : ""
      const tag = /^ghn:[a-f0-9]{32}$/.test(tagValue) ? tagValue : `ghn:${crypto.randomUUID().replace(/-/g, "").slice(0, 32)}`
      const providerResponse = await webpush.sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify({ tag, url: "/" }), {
        TTL: 60,
        urgency: "normal",
        timeout: 10_000,
        vapidDetails: { subject, publicKey, privateKey },
      })
      outcome = "accepted"
      const acceptedStatus = Number((providerResponse as { statusCode?: unknown } | null)?.statusCode)
      providerStatus = Number.isInteger(acceptedStatus) && acceptedStatus >= 200 && acceptedStatus < 300 ? acceptedStatus : 201
    } catch (error) {
      const status = errorStatus(error)
      providerStatus = status
      outcome = classifyPushFailure(error)
      retryAfter = retryAfterSeconds(error)
      errorCode = status ? `PUSH_HTTP_${status}` : (error instanceof Error && /^[A-Z0-9_.:-]{1,80}$/.test(error.message) ? error.message : "PUSH_DELIVERY_FAILED")
    }

    try {
      const completed = await rpc("gh_notification_push_outbox_complete", {
        p_outbox_id: outboxId,
        p_attempt_number: attemptNumber,
        p_outcome: outcome,
        p_provider_status: providerStatus,
        p_error_code: errorCode,
        p_retry_after_seconds: outcome === "retry" ? retryAfter : 60,
      }, supabaseUrl, serviceKey)
      if (completed?.ok !== true) summary.completionErrors++
      else if (outcome === "accepted") summary.accepted++
      else if (outcome === "retry") summary.retried++
      else if (outcome === "gone") summary.expired++
      else summary.failed++
    } catch { summary.completionErrors++ }
  }

  // Small bounded concurrency avoids serial 10-second provider stalls while
  // keeping pressure predictable for push services and the Supabase outbox.
  for (let offset = 0; offset < claimed.items.length; offset += 5) {
    await Promise.all(claimed.items.slice(offset, offset + 5).map(processItem))
  }

  return json({ ...summary, acceptanceMeaning: "Accepted by the push service; device display is not confirmed." })
})
