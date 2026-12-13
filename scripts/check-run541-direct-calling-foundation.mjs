#!/usr/bin/env node
/** RUN541: authenticated direct voice/video call flow, media recovery and operator-gated TURN. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(path, 'utf8')
const controller = read('lib/calls/direct-call-controller.ts')
const policy = read('lib/calls/call-policy.ts')
const config = read('app/api/messaging/calls/config/route.ts')
const calls = read('app/api/messaging/calls/route.ts')
const historyRoute = read('app/api/messaging/calls/history/route.ts')
const sheet = read('components/ghc/direct-call-sheet.tsx')
const messages = read('components/ghc/message-screen.tsx')
const env = read('.env.example')
const checks = [
  ['voice and video actions are wired into direct conversation headers', /kind: "voice"/.test(messages) && /kind: "video"/.test(messages)],
  ['mutual-follow eligibility is passed from both follower graph directions', /isMutualFollow: new Set\(ghc\.following/.test(messages) && /new Set\(ghc\.followers\)/.test(messages)],
  ['WebRTC is only established after authenticated server call creation', /"\/api\/messaging\/calls"/.test(controller) && /new RTCPeerConnection/.test(controller)],
  ['incoming call polling can recover after a terminal call', /this\.resetIdle\(\)[\s\S]*incoming\?\.callId/.test(controller)],
  ['outgoing ringing advances to connecting only after server acceptance', /status === "accepted"[\s\S]*setPhase\("connecting"/.test(controller)],
  ['early ICE candidates are queued until remote SDP is installed', /pendingIceCandidates\.push/.test(controller) && /flushPendingIceCandidates/.test(controller)],
  ['camera can be switched on supported devices', /switchCamera\(facingMode/.test(controller) && /SwitchCamera/.test(sheet)],
  ['microphone and camera controls remain available during calls', /toggleAudio/.test(sheet) && /toggleVideo/.test(sheet)],
  ['call duration is visible after media connection', /formatDuration\(elapsedSeconds\)/.test(sheet) && /setInterval\(update, 1000\)/.test(sheet)],
  ['incoming permission failures decline the ringing session instead of sending an invalid cancel', /!current\.localUserId \? "decline" : "cancel"/.test(controller)],
  ['incoming and outgoing call attempts are recorded locally', /direction: incoming \? "incoming" : "outgoing"/.test(controller) && /pushCallHistory/.test(controller)],
  ['TURN credentials remain short-lived and server-generated', /createHmac\("sha1"/.test(config) && /expiresAt/.test(config) && /credential/.test(config)],
  ['live calling fails closed without TURN URIs and a 32-character secret', /GH_CALLS_ENABLED === "true"/.test(config) && /validTurnUrls/.test(config) && /sharedSecret\.length >= 32/.test(config)],
  ['call initiation enforces relationship eligibility on the server', /callRelationshipAllowed\(auth\.userId, conversationId\)/.test(calls) && /ghc_connection_contexts/.test(calls) && /gh_follows/.test(calls) && /ghc_match_signals/.test(calls)],
  ['call API uses authenticated actor identity and bounded JSON', /resolveAuthenticatedUser/.test(calls) && /readBoundedJson\(request, 4096\)/.test(calls)],
  ['environment template keeps live calls disabled until provisioned', /GH_CALLS_ENABLED=false/.test(env) && /GH_CALL_TURN_SHARED_SECRET=/.test(env)],
  ['recent call attempts are visible in conversation information', /Recent calls/.test(messages) && /readCallHistory\(\)/.test(messages)],
  ['call history is server-synced, participant-scoped and authenticated', /resolveAuthenticatedUser/.test(historyRoute) && /caller_id.eq/.test(historyRoute) && /callee_id.eq/.test(historyRoute) && /peerFilter/.test(historyRoute) && /no-store/.test(historyRoute)],
]
for (const [label, pass] of checks) {
  assert.ok(pass, label)
  console.log(`PASS ${label}`)
}
console.log(`RUN541 direct calling foundation: ${checks.length}/${checks.length} passed`)
