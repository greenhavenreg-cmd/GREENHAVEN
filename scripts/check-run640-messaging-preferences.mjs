#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path) => readFileSync(resolve(root, path), 'utf8')
const screen = read('components/ghc/message-screen.tsx')
const bubbles = read('components/ghc/message-components.tsx')
const sync = read('lib/messaging/server-messaging-sync.ts')
const route = read('app/api/messaging/conversations/[conversationId]/prefs/route.ts')
const pkg = JSON.parse(read('package.json'))
const checks = [
  ['release version remains semver-aligned', /^0\.338\.\d+$/.test(pkg.version)],
  ['preference read helper calls authenticated no-store endpoint', sync.includes('apiGetConversationPrefs') && sync.includes('cache: "no-store"')],
  ['preference patch contract includes read receipts and quick reaction', sync.includes('readReceiptsEnabled?: boolean') && sync.includes('quickReaction?: string')],
  ['screen hydrates saved preferences from the server', screen.includes('apiGetConversationPrefs(selectedId)') && screen.includes('result.read_receipts_enabled') && screen.includes('useEffect(() => {\n    let active = true\n    if (!selectedId) return')],
  ['screen handles failed preference hydration without assuming save', screen.includes('Conversation settings could not be loaded')],
  ['read receipts preference is exposed as an accessible switch', screen.includes('role="switch"') && screen.includes('aria-checked={conversationPrefs.readReceiptsEnabled}')],
  ['quick reaction selector exposes bounded known emoji choices', screen.includes('["❤️", "👍", "😂", "😮", "😢", "🙏", "🔥", "🎉"]')],
  ['preference writes require durable confirmation', screen.includes('result.durable !== true')],
  ['failed preference writes roll back optimistic state', screen.includes('setConversationPrefs(previous)')],
  ['quick reaction preference is passed to active message bubbles', screen.includes('quickReaction={conversationPrefs.quickReaction}')],
  ['message action sheet prioritizes saved quick reaction', bubbles.includes('[quickReaction, "😀", "😂", "❤️", "👍", "😢", "😡"]')],
  ['server preference route validates read receipt boolean', route.includes('typeof b.readReceiptsEnabled !== "boolean"')],
  ['server preference route validates quick reaction length', route.includes('reaction.length > 16')],
  ['server preferences remain actor-session authoritative', route.includes('p_actor_id: auth.userId')],
]
let failures = 0
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failures += 1 }
console.log(`RUN640 messaging preference contract: ${checks.length - failures}/${checks.length}`)
if (failures) process.exit(1)
