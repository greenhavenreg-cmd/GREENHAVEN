#!/usr/bin/env node
import { readFileSync } from 'node:fs'
const app = readFileSync('components/ghc/app.tsx', 'utf8')
const css = readFileSync('app/globals.css', 'utf8')
const panel = readFileSync('components/ghc/post-reward/post-reward-panel.tsx', 'utf8')
const checks = [
  ['scroll handlers no longer control global navigation visibility', !/onTabScrollHideNav|ghc:bottom-nav-visibility/.test(app)],
  ['bottom navigation retains a fixed flex footprint', /flexBasis: "var\(--gh-bottom-nav-height\)"/.test(app) && /minHeight: "var\(--gh-bottom-nav-height\)"/.test(app)],
  ['main content pointer-down does not reveal or resize navigation', !/onPointerDown=\{\(\) => \{\s*if \(bottomNavHidden\)/.test(app)],
  ['primary shell uses stable small viewport sizing', /height:\s*100svh/.test(css)],
  ['mobile shell chrome avoids live backdrop blur', /@media \(max-width: 767px\)[\s\S]*?backdrop-filter:\s*none !important/.test(css)],
  ['header hook uses hysteresis and animation-frame cleanup', /leaveCompactAt/.test(readFileSync('lib/use-scroll-header.ts', 'utf8')) && /cancelAnimationFrame/.test(readFileSync('lib/use-scroll-header.ts', 'utf8'))],
  ['curation analytics are not fetched for every feed card', !/useEffect\(\(\) => \{ void refreshAnalytics\(\); \}/.test(panel) && /if \(open\) void refreshAnalytics/.test(panel)],
  ['analytics requests are bounded and cancellable', /setTimeout\(\(\) => controller\.abort\(\), 10_000\)/.test(panel) && /requestRef\.current\?\.abort\(\)/.test(panel)],
  ['stale analytics responses cannot overwrite current post data', /sequence !== sequenceRef\.current/.test(panel)],
  ['insights use a separate accessible modal sheet', /createPortal\(/.test(panel) && /role="dialog" aria-modal="true"/.test(panel)],
  ['modal supports Escape, focus trapping and background scroll restoration', /useDialogA11y<HTMLElement>\(open, closePanel\)/.test(panel) && /const closePanel = useCallback\(\(\) => \{[\s\S]*?setOpen\(false\)/.test(panel) && /ref=\{dialogRef\}/.test(panel) && /role="dialog"/.test(panel)],
  ['reward messaging preserves no-vote-minting boundary', /do not create GHC/.test(panel) && /server-authoritative rewards/.test(panel)],
]
let passed = 0
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (ok) passed++ }
console.log(`\nPhase 27 scroll immersion + curation UX: ${passed}/${checks.length} passed`)
if (passed !== checks.length) process.exit(1)
