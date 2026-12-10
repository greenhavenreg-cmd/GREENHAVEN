import { readFileSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const app = read('components/ghc/app.tsx')
const hook = read('lib/use-scroll-header.ts')
const css = read('app/globals.css')
const message = read('components/ghc/message-screen.tsx')
const composer = read('components/ghc/message-components.tsx')
const bell = read('components/ghc/notification-bell.tsx')
const events = read('lib/realtime/app-events.ts')
const checks = [
  ['bottom navigation is not driven by scroll or typing events', !/ghc:bottom-nav-visibility|ghc:message-typing|onTabScrollHideNav/.test(app + message + composer + bell + events)],
  ['content pointer-down no longer toggles navigation visibility', !/onPointerDown=\{\(\) => \{\s*if \(bottomNavHidden\)/.test(app)],
  ['bottom navigation keeps a constant flex footprint', /flexBasis: "var\(--gh-bottom-nav-height\)"/.test(app) && /minHeight: "var\(--gh-bottom-nav-height\)"/.test(app) && !/max-h-0 overflow-hidden/.test(app)],
  ['scroll events do not dynamically resize navigation', !/bottomNavHidden|setBottomNavHidden/.test(app)],
  ['legacy data-nav-hidden CSS cannot collapse the shell or navigation', !/data-nav-hidden/.test(app + css) && !/\.gh-app-shell\[data-nav-hidden/.test(css)],
  ['primary app shell uses stable small viewport units', /\.gh-app-shell\s*\{[^}]*height:\s*100vh/s.test(css) && /@supports \(height: 100svh\)[\s\S]*?\.gh-app-shell\s*\{[^}]*height:\s*100svh/s.test(css)],
  ['mobile shell chrome avoids expensive backdrop sampling', /@media \(max-width: 767px\)[\s\S]*?\.gh-bottom-nav,[\s\S]*?backdrop-filter:\s*none !important/.test(css)],
  ['scroll header uses threshold hysteresis', /leaveCompactAt\s*=\s*Math\.max\(0, threshold - 20\)/.test(hook)],
  ['scroll header does not dispatch bottom-navigation visibility events', !/bottom-nav-visibility|dispatchEvent/.test(hook)],
  ['scroll header coalesces events and cancels pending animation frames', /requestAnimationFrame/.test(hook) && /cancelAnimationFrame/.test(hook) && /useEffect\(\(\) => \(\) =>/.test(hook)],
  ['scroll header does not trigger state updates for every scroll position', !/setScrollTop|scrollTop:\s*number/.test(hook)],
]
let passed = 0
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (ok) passed++ }
console.log(`\nRUN535 scroll stability contract: ${passed}/${checks.length} passed`)
if (passed !== checks.length) process.exit(1)
