import assert from 'node:assert/strict'
import { validateCallSignalPayload } from '../lib/calls/signal-policy.mjs'
const validOffer = { type: 'offer', sdp: 'v=0\\r\\n' }
const validIce = { candidate: { candidate: 'candidate:1 1 UDP 1 192.0.2.1 1234 typ host', sdpMid: '0', sdpMLineIndex: 0, usernameFragment: 'abc' } }
const cases = [
  ['accepts a bounded matching offer', validateCallSignalPayload('offer', validOffer).ok],
  ['accepts a bounded matching answer', validateCallSignalPayload('answer', { type: 'answer', sdp: 'v=0' }).ok],
  ['accepts the RTCIceCandidate.toJSON envelope', validateCallSignalPayload('ice_candidate', validIce).ok],
  ['rejects offer/answer type confusion', !validateCallSignalPayload('offer', { type: 'answer', sdp: 'v=0' }).ok],
  ['rejects oversized SDP before database RPC', !validateCallSignalPayload('offer', { type: 'offer', sdp: 'x'.repeat(12001) }).ok],
  ['rejects unknown session description fields', !validateCallSignalPayload('offer', { ...validOffer, actorId: 'other' }).ok],
  ['rejects oversized ICE candidates', !validateCallSignalPayload('ice_candidate', { candidate: { candidate: 'x'.repeat(4097) } }).ok],
  ['rejects malformed ICE line index', !validateCallSignalPayload('ice_candidate', { candidate: { candidate: 'candidate:1', sdpMLineIndex: -1 } }).ok],
  ['rejects unknown ICE candidate fields', !validateCallSignalPayload('ice_candidate', { candidate: { candidate: 'candidate:1', url: 'https://attacker.invalid' } }).ok],
  ['rejects non-object signal payloads', !validateCallSignalPayload('offer', []).ok],
  ['rejects unknown signal kinds', !validateCallSignalPayload('pranswer', { type: 'pranswer', sdp: 'v=0' }).ok],
  ['normalizes accepted ICE payload to known RTC fields', Object.keys(validateCallSignalPayload('ice_candidate', validIce).payload.candidate).length === 4],
]
for (const [label, passed] of cases) { assert.ok(passed, label); console.log(`PASS ${label}`) }
console.log(`RUN592 call signaling payload policy: ${cases.length}/${cases.length} passed`)
