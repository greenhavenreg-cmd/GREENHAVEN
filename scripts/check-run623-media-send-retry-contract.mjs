#!/usr/bin/env node
import { readFileSync } from 'node:fs'
const context = readFileSync('contexts/ghc-context.tsx', 'utf8')
const screen = readFileSync('components/ghc/message-screen.tsx', 'utf8')
const checks = [
  ['Media sender exposes an explicit boolean result', /sendMediaMessage:\s*\([^\n]+\)\s*=>\s*Promise<boolean>/.test(context)],
  ['Media sender accepts a caller-supplied stable client message ID bounded to the API contract', /suppliedClientMessageId\?: string/.test(context) && /String\(suppliedClientMessageId \|\| generateId\(\)\)/.test(context) && /clientMessageId\.length > 80/.test(context)],
  ['Invalid media URLs fail closed with false', /addToast\("Upload the file to the server first, then send it in chat", "error"\)\s*return false/.test(context)],
  ['Server rejection returns false', /Could not send media message[\s\S]{0,80}return false/.test(context)],
  ['Confirmed media send returns true', /media_sent[\s\S]{0,120}return true/.test(context)],
  ['Unexpected send failures return false', /addToast\("Could not send media message", "error"\)\s*return false/.test(context)],
  ['Failed uploads retain retry metadata', /setPendingMediaRetries\(\(current\) => \[\.\.\.current/.test(screen)],
  ['Retry reuses the original idempotency key', /sendMediaMessage\(item\.conversationId, item\.url, item\.kind, item\.fileName, item\.id\)/.test(screen)],
  ['Retry updates the existing optimistic message instead of duplicating it', /messages: \(c\.messages \|\| \[\]\)\.some\(\(message\) => message\.id === clientMessageId\)/.test(context)],
  ['Retry is scoped to the active conversation', /item\.conversationId === selectedId/.test(screen)],
  ['Retry control is accessible and announces pending work', screen.includes('role="status" aria-live="polite"') && screen.includes('Retry send')],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failed++ }
console.log(`RUN623 Media Send Retry Contract: ${checks.length - failed}/${checks.length} passed`)
if (failed) process.exit(1)
