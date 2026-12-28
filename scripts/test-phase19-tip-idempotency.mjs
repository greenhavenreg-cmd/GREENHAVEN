import assert from 'node:assert/strict'
import { buildCreatorTipIdempotencyKey } from '../lib/server/creator/tip-idempotency.ts'
import { isCreatorTipRailEnabled } from '../lib/server/creator/tip-policy.ts'

const base = {
  tipperId: 'user-a',
  recipientId: 'creator-b',
  contentId: 'post-1',
  currency: 'PI',
  amount: 2,
}

const retryA = buildCreatorTipIdempotencyKey({ ...base, clientKey: 'tip-action-0001' })
const retryAAgain = buildCreatorTipIdempotencyKey({ ...base, clientKey: 'tip-action-0001' })
const laterTip = buildCreatorTipIdempotencyKey({ ...base, clientKey: 'tip-action-0002' })
const legacy = buildCreatorTipIdempotencyKey(base)
const legacyAgain = buildCreatorTipIdempotencyKey(base)

assert.equal(retryA.ok, true)
assert.equal(retryAAgain.ok, true)
assert.equal(retryA.key, retryAAgain.key, 'retry with same action key must recover same intent')
assert.notEqual(retryA.key, laterTip.key, 'new action key must allow a distinct later tip')
assert.equal(retryA.clientScoped, true)
assert.equal(legacy.ok, true)
assert.equal(legacy.key, legacyAgain.key, 'legacy fallback must remain deterministic')
assert.equal(buildCreatorTipIdempotencyKey({ ...base, clientKey: 'short' }).ok, false)
assert.equal(buildCreatorTipIdempotencyKey({ ...base, clientKey: 'invalid key with spaces' }).ok, false)
assert.equal(buildCreatorTipIdempotencyKey({ ...base, clientKey: 'x'.repeat(161) }).ok, false)

console.log('Phase 19 creator tip idempotency runtime: PASS (retry recovery, repeat tips, legacy fallback, invalid-key rejection)')

const originalEnv = Object.fromEntries(['PI_NETWORK', 'GH_DEPLOYMENT_PROFILE', 'NODE_ENV', 'VERCEL_ENV', 'GHC_ENV'].map((key) => [key, process.env[key]]))
function setPolicyEnv(values) {
  for (const key of Object.keys(originalEnv)) delete process.env[key]
  Object.assign(process.env, values)
}
setPolicyEnv({ PI_NETWORK: 'mainnet', GH_DEPLOYMENT_PROFILE: 'mainnet', NODE_ENV: 'production', VERCEL_ENV: 'production', GHC_ENV: 'production' })
assert.equal(isCreatorTipRailEnabled(), false, 'Mainnet tip settlement remains disabled while migrations are held')
setPolicyEnv({ PI_NETWORK: 'testnet', GH_DEPLOYMENT_PROFILE: 'testnet', NODE_ENV: 'production', VERCEL_ENV: 'preview', GHC_ENV: 'testnet' })
assert.equal(isCreatorTipRailEnabled(), true, 'Testnet preview retains the verified tip rail')
setPolicyEnv({ NODE_ENV: 'production', VERCEL_ENV: 'production', GHC_ENV: 'production' })
assert.equal(isCreatorTipRailEnabled(), false, 'unknown production environment fails closed')
setPolicyEnv({ NODE_ENV: 'development' })
assert.equal(isCreatorTipRailEnabled(), true, 'local development remains usable')
for (const [key, value] of Object.entries(originalEnv)) {
  if (value === undefined) delete process.env[key]
  else process.env[key] = value
}
console.log('Phase 19 creator tip environment policy: PASS (Mainnet disabled, Testnet preview enabled, unknown production fails closed)')
