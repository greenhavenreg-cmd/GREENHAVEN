const encoder = new TextEncoder()

/** Copy typed-array bytes into an owned ArrayBuffer for strict Web Crypto BufferSource types.
 * This also avoids passing a view whose backing store could be a SharedArrayBuffer.
 */
function toOwnedArrayBuffer(value: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(value.byteLength)
  new Uint8Array(buffer).set(value)
  return buffer
}

export function decodeBase64Url(value: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("BASE64URL_INVALID")
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/")
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4)
  const raw = atob(padded)
  return Uint8Array.from(raw, (char) => char.charCodeAt(0))
}

export function encodeBase64Url(value: Uint8Array): string {
  let binary = ""
  for (const byte of value) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "")
}

export async function decryptEnvelope(envelope: string, keyBytes: Uint8Array): Promise<string> {
  const parts = envelope.split(".")
  if (parts.length !== 4 || parts[0] !== "v1") throw new Error("PUSH_SECRET_ENVELOPE_INVALID")
  const iv = decodeBase64Url(parts[1])
  const tag = decodeBase64Url(parts[2])
  const ciphertext = decodeBase64Url(parts[3])
  if (iv.length !== 12 || tag.length !== 16 || ciphertext.length > 8192) throw new Error("PUSH_SECRET_ENVELOPE_INVALID")
  const combined = new Uint8Array(ciphertext.length + tag.length)
  combined.set(ciphertext)
  combined.set(tag, ciphertext.length)
  const key = await crypto.subtle.importKey("raw", toOwnedArrayBuffer(keyBytes), { name: "AES-GCM" }, false, ["decrypt"])
  const clear = await crypto.subtle.decrypt({
    name: "AES-GCM",
    iv: toOwnedArrayBuffer(iv),
    additionalData: toOwnedArrayBuffer(encoder.encode("greenhaven:web-push-subscription:v1")),
    tagLength: 128,
  }, key, toOwnedArrayBuffer(combined))
  return new TextDecoder().decode(clear)
}

export async function validateVapidPair(publicKeyValue: string, privateKeyValue: string): Promise<boolean> {
  try {
    const publicBytes = decodeBase64Url(publicKeyValue)
    const privateBytes = decodeBase64Url(privateKeyValue)
    if (publicBytes.length !== 65 || publicBytes[0] !== 4 || privateBytes.length !== 32) return false
    const x = encodeBase64Url(publicBytes.slice(1, 33))
    const y = encodeBase64Url(publicBytes.slice(33, 65))
    const d = encodeBase64Url(privateBytes)
    const privateKey = await crypto.subtle.importKey("jwk", {
      kty: "EC", crv: "P-256", x, y, d, ext: true, key_ops: ["sign"],
    }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"])
    const publicKey = await crypto.subtle.importKey("jwk", {
      kty: "EC", crv: "P-256", x, y, ext: true, key_ops: ["verify"],
    }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"])
    const challenge = crypto.getRandomValues(new Uint8Array(32))
    const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, challenge)
    return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, publicKey, signature, challenge)
  } catch { return false }
}
