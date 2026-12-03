import assert from 'node:assert/strict'
import { classifyPushFailure } from '../supabase/functions/notification-push-worker/delivery-policy.ts'

assert.equal(classifyPushFailure({ statusCode: 404 }), 'gone')
assert.equal(classifyPushFailure({ statusCode: 410 }), 'gone')
for (const statusCode of [408, 425, 429, 500, 502, 503, 504]) {
  assert.equal(classifyPushFailure({ statusCode }), 'retry', `HTTP ${statusCode} should retry`)
}
for (const statusCode of [400, 401, 403, 404 + 1, 413, 422]) {
  assert.equal(classifyPushFailure({ statusCode }), 'failed', `HTTP ${statusCode} should fail permanently`)
}
for (const code of ['ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED', 'EHOSTUNREACH', 'ENETUNREACH', 'EAI_AGAIN', 'ENOTFOUND', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_SOCKET']) {
  assert.equal(classifyPushFailure({ code }), 'retry', `${code} should retry`)
}
assert.equal(classifyPushFailure({ name: 'AbortError' }), 'retry')
assert.equal(classifyPushFailure({ name: 'TimeoutError' }), 'retry')
for (const error of [
  new Error('PUSH_SECRET_ENVELOPE_INVALID'),
  new Error('PUSH_SUBSCRIPTION_INVALID'),
  new Error('PUSH_ENCRYPTION_VERSION_UNSUPPORTED'),
  { name: 'OperationError' },
  null,
  'bad error',
]) {
  assert.equal(classifyPushFailure(error), 'failed', 'deterministic local faults must not consume retry attempts')
}
console.log('RUN567 push delivery policy runtime invariants: 32/32 passed')
