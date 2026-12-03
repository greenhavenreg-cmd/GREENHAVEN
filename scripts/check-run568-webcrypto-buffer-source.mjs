import fs from 'node:fs'
import assert from 'node:assert/strict'

const source = fs.readFileSync('supabase/functions/notification-push-worker/crypto.ts', 'utf8')
const test = fs.readFileSync('scripts/test-run566-push-envelope.mjs', 'utf8')
let passed = 0
const check = (condition, label) => { assert.ok(condition, label); passed++ }
check(source.includes('function toOwnedArrayBuffer(value: Uint8Array): ArrayBuffer'), 'Web Crypto inputs are copied into an explicitly owned ArrayBuffer')
check(source.includes('importKey("raw", toOwnedArrayBuffer(keyBytes)'), 'AES-GCM raw key import uses an ArrayBuffer-backed BufferSource')
check(source.includes('iv: toOwnedArrayBuffer(iv)'), 'AES-GCM IV uses an ArrayBuffer-backed BufferSource')
check(source.includes('additionalData: toOwnedArrayBuffer(encoder.encode("greenhaven:web-push-subscription:v1"))'), 'AES-GCM authenticated additional data retains its exact domain-separation value')
check(source.includes('toOwnedArrayBuffer(combined)'), 'AES-GCM ciphertext and tag use an ArrayBuffer-backed BufferSource')
check(source.includes('tagLength: 128'), 'AES-GCM authentication tag length remains 128 bits')
check(test.includes('decryptEnvelope') && test.includes('tamperedParts'), 'existing envelope round-trip and tamper rejection tests remain registered')
console.log(`RUN568 Web Crypto BufferSource compatibility: ${passed}/${passed} checks passed`)
