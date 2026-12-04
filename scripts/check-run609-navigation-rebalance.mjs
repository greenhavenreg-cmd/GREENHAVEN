import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const app = readFileSync('components/ghc/app.tsx', 'utf8')
const actions = readFileSync('components/ghc/premium-surface-actions.tsx', 'utf8')
const destinations = readFileSync('lib/navigation/destinations.ts', 'utf8')
const feed = readFileSync('components/ghc/enhanced-feed-screen.tsx', 'utf8')
const checks = [
  ['six requested bottom destinations appear in requested order', /const NAV_ITEMS = \[\s*\{ id: "home"[\s\S]*?\{ id: "ecosystem"[\s\S]*?\{ id: "marketplace"[\s\S]*?\{ id: "communities"[\s\S]*?\{ id: "messages"[\s\S]*?\{ id: "profile"/.test(app)],
  ['Marketplace opens from its bottom navigation destination', /if \(id === "marketplace"\)[\s\S]*?ghc:open-marketplace[\s\S]*?bottom-navigation/.test(app)],
  ['Marketplace retains the shared bottom navigation while open', /if \(marketplaceOpen\)[\s\S]*?MarketplaceScreenLazy[\s\S]*?renderBottomNavigation\(\)/.test(app)],
  ['Ecosystem remains a dedicated bottom navigation destination', /if \(id === "ecosystem"\)[\s\S]*?ghc:open-ecosystem/.test(app)],
  ['Community destination navigates to the existing communities tab', /if \(isPrimaryTab\(id as any\)\)[\s\S]*?setTab\(id as any\)/.test(app) && /\{ id: "communities", icon: UsersRound, label: "Community" \}/.test(app)],
  ['Discovery shortcut occupies the trailing header position after Cart', /onClick=\{openCart\}[\s\S]*?onClick=\{openDiscovery\}[\s\S]*?aria-label="Open Discovery"/.test(actions)],
  ['Discovery shortcut routes to the existing discovery tab', /ghc:navigate-tab", \{ detail: "discover" \}/.test(actions)],
  ['Cart remains in the header with its live item count', /onClick=\{openCart\}[\s\S]*?cartCount > 0/.test(actions)],
  ['Notification bell is restored in the Feed header only', /NotificationBell/.test(actions) && /showNotifications/.test(actions) && /<PremiumSurfaceActions showNotifications \/>/.test(feed)],
  ['Canonical bottom navigation registry matches the six destinations', /BOTTOM_NAV_IDS = \["home", "ecosystem", "marketplace", "communities", "messages", "profile"\]/.test(destinations)],
]
for (const [name, passed] of checks) { console.log(`${passed ? 'PASS' : 'FAIL'} ${name}`); assert.ok(passed, name) }
console.log(`RUN615 Feed header and navigation ${checks.length}/${checks.length} passed`)
