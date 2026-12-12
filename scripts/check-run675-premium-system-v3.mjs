import fs from 'node:fs'
import assert from 'node:assert/strict'

const css = fs.readFileSync(new URL('../app/gh-premium-system-v3.css', import.meta.url), 'utf8')
const layout = fs.readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8')
const surface = fs.readFileSync(new URL('../components/ghc/ui/product-surface.tsx', import.meta.url), 'utf8')
const roots = {
  feed: fs.readFileSync(new URL('../components/ghc/enhanced-feed-screen.tsx', import.meta.url), 'utf8'),
  profile: fs.readFileSync(new URL('../components/ghc/profile-screen.tsx', import.meta.url), 'utf8'),
  messages: fs.readFileSync(new URL('../components/ghc/message-screen.tsx', import.meta.url), 'utf8'),
  community: fs.readFileSync(new URL('../components/ghc/communities-screen.tsx', import.meta.url), 'utf8'),
  marketplace: fs.readFileSync(new URL('../components/ghc/marketplace-screen.tsx', import.meta.url), 'utf8'),
  rewards: fs.readFileSync(new URL('../components/ghc/rewards-centre-screen.tsx', import.meta.url), 'utf8'),
}
const checks = [
  ['premium system stylesheet is imported after prior product layers', layout.indexOf('gh-premium-system-v3.css') > layout.indexOf('gh-product-experience-v2.css')],
  ['shared system defines light and dark design tokens', css.includes(':root') && css.includes('.dark') && css.includes('--gh-v3-emerald')],
  ['shared system provides consistent focus and form interaction states', css.includes(':focus-visible') && css.includes('input,textarea,select')],
  ['shared system standardizes card surfaces and interactive feedback', css.includes('[data-gh-card]') && css.includes('[data-gh-interactive="card"]')],
  ['shared system includes accessible reduced-motion behavior', /prefers-reduced-motion:\s*reduce/.test(css)],
  ['shared system respects hover-capable device input', /hover:hover/.test(css)],
  ['shared system supports tabs, status, progress and dialogs', ['[role="tablist"]','[role="status"]','[role="progressbar"]','[role="dialog"]'].every((x) => css.includes(x))],
  ['shared SurfaceIntro uses semantic section and heading structure', surface.includes('<section') && surface.includes('<h2')],
  ['shared SurfaceIntro supports contextual icon and tone mapping', surface.includes('icon?: LucideIcon') && surface.includes('ICON_TONE_CLASS')],
  ['shared surface and action components expose stable semantic hooks', surface.includes('data-gh-card="surface-intro"') && surface.includes('data-gh-interactive="card"')],
  ['feed root adopts design system v3', roots.feed.includes('gh-world-feed') && roots.feed.includes('data-gh-design-system="v3"')],
  ['profile root adopts design system v3', roots.profile.includes('gh-world-profile') && roots.profile.includes('data-gh-design-system="v3"')],
  ['message inbox and thread preserve their distinct roots with v3 hooks', roots.messages.includes('gh-world-inbox') && roots.messages.includes('gh-messages-shell') && roots.messages.includes('data-gh-design-system="v3"')],
  ['community root adopts design system v3', roots.community.includes('gh-world-community') && roots.community.includes('data-gh-design-system="v3"')],
  ['marketplace root adopts design system v3', roots.marketplace.includes('gh-marketplace-shell') && roots.marketplace.includes('data-gh-design-system="v3"')],
  ['rewards root adopts design system v3 without replacing its domain marker', roots.rewards.includes('data-gh-design-system="v3"') && roots.rewards.includes('data-gh-experience="rewards-v2"')],
  ['no new client-side wallet, reward or payment authority was added', !/set(?:Balance|Wallet|Ghc|RewardAmount)\s*\(/.test(surface)],
]
let failed = 0
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`)
  if (!ok) failed++
}
console.log(`RUN675 premium system v3: ${checks.length - failed}/${checks.length} checks passed`)
if (failed) process.exitCode = 1
