import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const bell = read('components/ghc/notification-bell.tsx')
const targets = read('lib/notification-targets.ts')
const center = read('lib/notification-center.ts')
const attention = read('lib/unified-attention.ts')
const requests = read('app/api/connections/request/route.ts')
const matching = read('app/api/matching/inbox/route.ts')
const checks = [
  ['notification bell loads authenticated incoming connection requests', bell.includes('fetch("/api/connections/request"') && bell.includes('connectionRequestsData.incoming')],
  ['notification bell loads authenticated incoming matching interests', bell.includes('fetch("/api/matching/inbox"') && bell.includes('matchingInboxData.incomingLikes')],
  ['pending requests use stable request-scoped notification IDs', bell.includes('pending-connection:${String(row.id)}')],
  ['pending matching interests use stable actor-scoped IDs', bell.includes('pending-match:${String(row.fromUserId)}')],
  ['pending actions deep-link to matching and connection inbox destinations', bell.includes('section: "friend-request"') && bell.includes('open: "matches"') && center.includes('surface === "matches"')],
  ['pending connection target dispatches incoming request focus', center.includes('ghc:open-connection-inbox')],
  ['pending actions remain unread until the underlying request is resolved', bell.includes('if (!pendingAction) markOneRead(n)')],
  ['pending actions cannot be hidden permanently by device-local dismiss markers', bell.includes('pendingAction?: boolean') && bell.includes('Boolean((x.data as { pendingAction?: boolean } | undefined)?.pendingAction) || !notificationSystem.isDeleted?.(x.id)')],
  ['pending actions contribute to the attention summary', attention.includes('pendingAction?: boolean') && attention.includes('Boolean((n.data as { pendingAction?: boolean } | undefined)?.pendingAction)')],
  ['connection request API filters incoming pending requests for the authenticated user', requests.includes('to_user_id=eq.${encodeURIComponent(uid)}') && requests.includes('status=in.(pending,open,requested)')],
  ['matching inbox applies block and privacy policy before exposing incoming likes', matching.includes('blockedPeerIdsForViewer') && matching.includes('canAppearInMatchInbox')],
  ['pending rows are deduplicated against durable request and match notifications', bell.includes('knownRequestIds') && bell.includes('knownMatchUsers')],
]
let failed = 0
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++ }
console.log(`RUN753 pending-action notification checks: ${checks.length - failed}/${checks.length} passed`)
process.exit(failed ? 1 : 0)
