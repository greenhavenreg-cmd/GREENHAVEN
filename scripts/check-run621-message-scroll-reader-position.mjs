#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const screen = readFileSync(join(root, 'components/ghc/message-screen.tsx'), 'utf8')
const checks = [
  ['Message reader position is tracked independently of React renders', /const stickToBottomRef = useRef\(true\)/.test(screen)],
  ['Conversation opening resets the scroll-follow policy', /setSelectedId\(id\)[\s\S]{0,100}stickToBottomRef\.current = true/.test(screen)],
  ['New messages do not force-scroll readers who moved away from the latest message', /if \(stickToBottomRef\.current\) \{\s*bottomRef\.current\?\.scrollIntoView/.test(screen)],
  ['Scroll-follow state is based on actual distance from the bottom', /scrollHeight - el\.scrollTop - el\.clientHeight <= 120/.test(screen)],
  ['Loading older messages preserves the previous visual scroll position', /scroller\.scrollTop = previous\.top \+ \(scroller\.scrollHeight - previous\.height\)/.test(screen)],
  ['Explicit message sends still return the sender to the latest message', /stickToBottomRef\.current = true[\s\S]{0,120}bottomRef\.current\?\.scrollIntoView\(\{ behavior: "smooth"/.test(screen)],
  ['Pull-to-refresh touch start is held in a component ref, not a DOM expando', /const pullStartYRef = useRef<number \| null>\(null\)/.test(screen) && !/_pullY/.test(screen)],
  ['Cancelled touch gestures clear the pending pull-to-refresh gesture', /onTouchCancel=\{\(\) => \{ pullStartYRef\.current = null \}\}/.test(screen)],
  ['Touch end consumes and clears the gesture before refreshing', /const start = pullStartYRef\.current\s*pullStartYRef\.current = null/.test(screen) && /e\.currentTarget\.scrollTop > 0/.test(screen)],
]
let failed = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`)
  if (!ok) failed++
}
console.log(`RUN621 Message Scroll Reader Position: ${checks.length - failed}/${checks.length} passed`)
if (failed) process.exit(1)
