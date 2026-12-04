#!/usr/bin/env node
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const context = read('../contexts/ghc-context.tsx')
const screen = read('../components/ghc/message-screen.tsx')
const search = read('../components/ghc/global-search.tsx')
const failures = []
const check = (condition, label) => {
  if (condition) console.log(`PASS ${label}`)
  else failures.push(label)
}

check(context.includes('refreshConversations: () => Promise<{ ok: boolean; count: number; durable?: boolean }>'), 'Messaging context declares a typed inbox refresh contract')
check(context.includes('const { apiListConversations } = await import("@/lib/messaging/server-messaging-sync")'), 'Inbox refresh uses the authenticated no-store conversations API helper')
check(context.includes('!remote?.httpOk || remote?.ok !== true || !Array.isArray(remote.conversations)'), 'Inbox refresh rejects failed or malformed API responses')
check(context.includes('setState((current) => ({ ...current, conversations: rows }))'), 'Inbox refresh updates canonical provider state only after validation')
check(context.includes('retaining last known conversations'), 'Inbox refresh preserves the last known inbox after failure')
check(context.includes('      refreshConversations,') && context.slice(context.indexOf('  const messagingValue = useMemo('), context.indexOf('  const feedValue')).includes('      refreshConversations,'), 'Provider exposes refresh callback and tracks it in memo dependencies')
check(screen.includes('loadConversationMessages, markConversationRead, refreshConversations } = messaging'), 'Messages screen consumes the typed refresh method')
check(!screen.includes('loadConversations'), 'Messages screen no longer calls the undeclared legacy loadConversations method')
check(screen.includes('[conversations, selectedId, refreshConversations, loadConversationMessages]'), 'Reconciliation effect tracks stable callback dependencies')
check(search.includes('}, [q, blocked, muted, stale, serverOk, serverPeople])'), 'People search memo lists only values used by its calculation')
check(search.includes('}, [q, stale, serverOk, serverPosts])'), 'Post search memo lists only values used by its calculation')

if (failures.length) {
  console.error(`RUN625 Messaging Inbox Refresh Contract: ${failures.length} failure(s)`)
  for (const failure of failures) console.error(`FAIL ${failure}`)
  process.exit(1)
}
console.log('RUN625 Messaging Inbox Refresh Contract: 11/11 passed')
