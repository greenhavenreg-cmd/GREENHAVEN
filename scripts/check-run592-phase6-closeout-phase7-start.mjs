import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const root = process.cwd()
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const pkg = JSON.parse(read('package.json'))
const signals = read('app/api/messaging/calls/[callId]/signals/route.ts')
const policy = read('lib/calls/signal-policy.mjs')
const search = read('app/api/social/search/route.ts')
const discover = read('app/api/social/people/discover/route.ts')
const matchSignal = read('app/api/matching/signal/route.ts')
const matchInbox = read('app/api/matching/inbox/route.ts')
const phase6 = read('docs/phase6/RUN592-PHASE6-MESSAGING-COMMUNICATION-CLOSEOUT.md')
const phase7 = read('docs/phase7/RUN592-PHASE7-DISCOVERY-MATCHING-START.md')
const checks = [
  ['call signal route validates payload before durable RPC', signals.indexOf('validateCallSignalPayload') < signals.indexOf('socialRpc("gh_call_signal_append"')],
  ['call signal route persists only normalized validated payload', /p_payload: validated\.payload/.test(signals)],
  ['offer and answer require matching type and bounded SDP', /payload\.type !== kind/.test(policy) && /MAX_SDP_LENGTH/.test(policy)],
  ['offer/answer reject unrecognized fields', /keys\.some\(\(key\) => key !== 'type' && key !== 'sdp'\)/.test(policy)],
  ['ICE candidate fields are explicitly allowlisted', /new Set\(\['candidate', 'sdpMid', 'sdpMLineIndex', 'usernameFragment'\]\)/.test(policy)],
  ['ICE candidate text and mid fields are bounded', /MAX_CANDIDATE_LENGTH/.test(policy) && /MAX_MID_LENGTH/.test(policy)],
  ['ICE line index is an integer within range', /Number\.isSafeInteger\(candidate\.sdpMLineIndex\)/.test(policy) && /candidate\.sdpMLineIndex > 65535/.test(policy)],
  ['signaling policy has runtime tests for malformed and oversized payloads', read('scripts/test-run592-call-signal-policy.mjs').includes('rejects oversized ICE candidates')],
  ['Phase 6 closeout documents durable message and receipt boundaries', ['idempotency', 'replay-safe receipts', 'participant', 'account'].every((term) => phase6.toLowerCase().includes(term))],
  ['Phase 6 closeout records media, push and call activation as outstanding', ['malware scanning', 'Remote push sender deployment', 'Live TURN/STUN'].every((term) => phase6.includes(term))],
  ['Phase 7 discovery uses durable fail-closed rate limiting', /checkDurableRateLimit/.test(search) && /onUnavailable: "deny"/.test(search)],
  ['Phase 7 search does not advertise local fallback during DB outage', !/client may fall back to local discovery/.test(search) && /SOCIAL_DB_UNAVAILABLE/.test(search)],
  ['Phase 7 search rejects partial requested-source failure', /sourceFailed/.test(search) && /hasArrayResult/.test(search) && /Array\.isArray/.test(search) && /SEARCH_SOURCE_UNAVAILABLE/.test(search)],
  ['Phase 7 search private no-store covers short query and auth error', /const noStore = \{ "Cache-Control": "private, no-store" \}/.test(search) && /status: 401, headers: noStore/.test(search) && /headers: noStore/.test(search)],
  ['People discovery remains database-authoritative and fail-closed', /gh_discovery_candidates/.test(discover) && /DISCOVERY_UNAVAILABLE/.test(discover)],
  ['Matching signal derives actor from session and uses durable RPC', /p_from_user_id: auth\.userId/.test(matchSignal) && /ghc_match_signal_upsert/.test(matchSignal)],
  ['Matching inbox fails closed on incomplete block/profile sources', /blockResult\.ok/.test(matchInbox) && /MATCH_INBOX_UNAVAILABLE/.test(matchInbox)],
  ['Phase 7 roadmap covers eligibility, ranking and graph policy', ['Discovery eligibility and privacy', 'Ranking and recommendations', 'Connection intent and graph'].every((term) => phase7.includes(term))],
  ['RUN592 gate is registered after RUN591 in static verification', pkg.scripts['verify:static'].indexOf('check-run591-phase5-closeout-phase6-start.mjs') < pkg.scripts['verify:static'].indexOf('check-run592-phase6-closeout-phase7-start.mjs')],
  ['RUN592 gate is registered after RUN591 in prebuild verification', pkg.scripts['prebuild:checks'].indexOf('check-run591-phase5-closeout-phase6-start.mjs') < pkg.scripts['prebuild:checks'].indexOf('check-run592-phase6-closeout-phase7-start.mjs')],
  ['package and lockfile versions remain synchronized', pkg.version === JSON.parse(read('package-lock.json')).version],
]
for (const [label, passed] of checks) { assert.ok(passed, label); console.log(`PASS ${label}`) }
console.log(`RUN592 Phase 6 closeout / Phase 7 start: ${checks.length}/${checks.length} passed`)
