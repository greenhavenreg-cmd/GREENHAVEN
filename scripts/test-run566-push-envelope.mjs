import assert from 'node:assert/strict'
import { createECDH, createHash, webcrypto } from 'node:crypto'
process.env.WEB_PUSH_SUBSCRIPTION_ENCRYPTION_KEY = Buffer.alloc(32, 0x5a).toString('base64url')

const { encryptPushSecret, decryptPushSecret, validateVapidConfiguration, getPushSubscriptionEncryptionKeyFingerprint } = await import('../lib/server/notifications/push-secrets.ts')
const { decryptEnvelope, validateVapidPair, encodeBase64Url } = await import('../supabase/functions/notification-push-worker/crypto.ts')
const keyBytes = Buffer.from(process.env.WEB_PUSH_SUBSCRIPTION_ENCRYPTION_KEY, 'base64url')
const expectedFingerprint = createHash('sha256').update(keyBytes).digest('base64url')
assert.equal(getPushSubscriptionEncryptionKeyFingerprint(), expectedFingerprint, 'application exposes a non-secret stable key fingerprint')
const workerFingerprint = encodeBase64Url(new Uint8Array(await webcrypto.subtle.digest('SHA-256', keyBytes)))
assert.equal(workerFingerprint, expectedFingerprint, 'Edge worker computes the same encryption-key fingerprint')

const values = [
  'https://fcm.googleapis.com/fcm/send/test-endpoint-token',
  Buffer.alloc(65, 0x31).toString('base64url'),
  Buffer.alloc(16, 0x21).toString('base64url'),
]
for (const value of values) {
  const envelope = encryptPushSecret(value)
  assert.equal(decryptPushSecret(envelope), value, 'server encrypt/decrypt round-trip')
  assert.equal(await decryptEnvelope(envelope, keyBytes), value, 'Edge worker WebCrypto decrypts server envelope')
}
const authEnvelope = encryptPushSecret(values[2])
assert.ok(authEnvelope.length >= 40 && authEnvelope.length < 80, 'minimum accepted auth key creates an envelope shorter than the former 80-char constraint')
const tamperedParts = authEnvelope.split('.')
tamperedParts[2] = `${tamperedParts[2][0] === 'A' ? 'B' : 'A'}${tamperedParts[2].slice(1)}`
await assert.rejects(() => decryptEnvelope(tamperedParts.join('.'), keyBytes))
await assert.rejects(() => decryptEnvelope('v2.a.b.c', keyBytes))

// Fixed valid P-256 scalars make this crypto contract deterministic across Node/OpenSSL builds.
const privateScalar = Buffer.alloc(32)
privateScalar[31] = 1
const ecdh = createECDH('prime256v1')
ecdh.setPrivateKey(privateScalar)
const publicKey = ecdh.getPublicKey('base64url', 'uncompressed')
const privateKey = privateScalar.toString('base64url')
const appValidation = validateVapidConfiguration(publicKey, privateKey, 'mailto:push-ops@greenhaven.example')
assert.equal(appValidation.valid, true, 'application accepts matching P-256 VAPID keypair')
assert.equal(await validateVapidPair(publicKey, privateKey), true, 'Edge worker verifies matching VAPID keypair')
const otherScalar = Buffer.alloc(32)
otherScalar[31] = 2
assert.equal(await validateVapidPair(publicKey, otherScalar.toString('base64url')), false, 'Edge worker rejects mismatched VAPID keypair')

console.log('RUN566 push envelope/VAPID runtime invariants: 14/14 passed')
