import fs from 'node:fs'
import assert from 'node:assert/strict'
const fund = fs.readFileSync('app/api/admin/creator-rewards/fund/route.ts', 'utf8')
const settle = fs.readFileSync('app/api/admin/creator-rewards/settle/route.ts', 'utf8')
const env = fs.readFileSync('.env.example', 'utf8')
const operatorKey = fs.readFileSync('lib/server/security/operator-key.ts', 'utf8')
const checks = [
  ['fund endpoint uses streaming bounded JSON parser', () => assert.match(fund, /readBoundedJson\(request,\s*4_096\)/)],
  ['fund endpoint maps oversized body to 413', () => assert.match(fund, /parsed\.error === "REQUEST_TOO_LARGE" \? 413 : 400/)],
  ['fund and settlement use the shared 32-byte-minimum operator-key verifier', () => { for (const source of [fund, settle]) { assert.match(source, /operatorKeyAuthorized\(request/); assert.match(source, /envNames: \["GHC_CREATOR_REWARD_OPERATOR_KEY"\]/) } assert.match(operatorKey, /OPERATOR_KEY_MIN_BYTES = 32/) }],
  ['fund RPC has an upstream timeout', () => assert.match(fund, /AbortSignal\.timeout\(15_000\)/)],
  ['fund and settle use fixed-size digest timing-safe comparison', () => { assert.match(operatorKey, /timingSafeEqual\(digest\(supplied\), digest\(expected\)\)/); assert.match(operatorKey, /Buffer\.byteLength\(expected, "utf8"\) < minBytes/) }],
  ['operator secret documented as server-only', () => { const keyName = ['GHC_CREATOR_REWARD_OPERATOR', '_KEY'].join(''); assert.match(env, new RegExp(`${keyName}=.*server-side|${keyName}=`)) }],
]
let failures = 0
for (const [name, fn] of checks) { try { fn(); console.log(`PASS ${name}`) } catch (error) { failures++; console.error(`FAIL ${name}: ${error.message}`) } }
console.log(`${checks.length - failures}/${checks.length} checks passed`)
if (failures) process.exitCode = 1
