#!/usr/bin/env node
/** RUN681 cross-module premium experience contract; presentation only. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const css = read('app/gh-experience-atlas-run681.css')
const layout = read('app/layout.tsx')
const shell = read('components/ghc/app.tsx')
const pkg = JSON.parse(read('package.json'))
const roots = {
  feed: read('components/ghc/enhanced-feed-screen.tsx'),
  discovery: read('components/ghc/discovery-grid-screen.tsx'),
  profile: read('components/ghc/profile-screen.tsx'),
  messages: read('components/ghc/message-screen.tsx'),
  communities: read('components/ghc/communities-screen.tsx'),
  marketplace: read('components/ghc/marketplace-screen.tsx'),
  rewards: read('components/ghc/rewards-centre-screen.tsx'),
  membership: read('components/ghc/premium-membership-screen.tsx'),
  wallet: read('features/wallet/wallet-screen.tsx'),
  ecosystem: read('components/ghc/greenhaven-ecosystem-screen.tsx'),
  settings: read('components/ghc/settings.tsx'),
  fieldResearch: read('components/field/field-desk-client.tsx'),
  researchStudio: read('components/field/research-studio-client.tsx'),
  productivity: read('components/ghc/productivity-workspace.tsx'),
  curation: read('components/ghc/premium/curation-studio.tsx'),
  treasury: read('app/admin/treasury/page.tsx'),
  evidenceReview: read('components/field/admin-evidence-workspace.tsx'),
}
const checks = [
  ['Atlas stylesheet is loaded after all previous experience layers', layout.indexOf('gh-experience-atlas-run681.css') > layout.indexOf('gh-experience-elite-run677.css')],
  ['authenticated primary shell opts into Atlas experience', shell.includes('data-gh-experience="atlas-v4"')],
  ['all active social, commerce, wallet, reward, research and productivity surfaces retain module roots', Object.values(roots).every((source) => source.includes('data-gh-module=') || source.includes('gh-world-'))],
  ['standalone research, field, productivity, curation, treasury and evidence review screens opt into Atlas', ['fieldResearch','researchStudio','productivity','curation','treasury','evidenceReview'].every((name) => roots[name].includes('data-gh-experience=\"atlas-v4\"'))],
  ['nested app-shell modules receive universal card and main-canvas coverage', css.includes('.gh-app-shell[data-gh-experience=\"atlas-v4\"] > main') && css.includes('[class*=\"rounded-\"][class*=\"border\"][class*=\"bg-card\"]')],
  ['module-specific accent identities cover social, finance, commerce and utility worlds', ['feed','discovery','messages','communities','marketplace','wallet','rewards','membership','ecosystem','settings'].every((name) => css.includes(`data-gh-module="${name}"`))],
  ['GreenHaven accent system stays visually distinct from Pi brand palette guidance', css.includes('--gh-atlas-accent: #087f91') && css.includes('--gh-atlas-accent: #168b83') && css.includes('--gh-atlas-accent: #0b9a70') && !/--gh-atlas-accent:\s*#(?:8b63c9|8b62c8|c18a35|b47b27)/i.test(css)],
  ['cross-module cards use shared elevated surface language', css.includes('[data-gh-card]') && css.includes('[data-gh-interactive="card"]') && css.includes('--gh-atlas-shadow-raised')],
  ['navigation has active, focus and premium create states', css.includes('.gh-bottom-nav button[aria-current="page"]') && css.includes('.gh-create-fab') && css.includes(':focus-visible')],
  ['reactions and tabs expose selected states without adding fake actions', css.includes('[aria-pressed="true"]') && css.includes('[role="tab"][aria-selected="true"]')],
  ['financial, rewards and marketplace figures retain numeric clarity', css.includes('.gh-world-wallet') && css.includes('.gh-world-rewards') && css.includes('.gh-world-marketplace')],
  ['transitions respect reduced-motion and high-contrast preferences', css.includes('prefers-reduced-motion:reduce') && css.includes('prefers-contrast:more')],
  ['mobile and wide desktop layouts are explicitly covered', css.includes('max-width: 390px') && css.includes('min-width: 768px') && css.includes('min-width: 1280px')],
  ['no authentication, entitlement, wallet, payment or database authority added', !/\b(?:SECURITY DEFINER|INSERT INTO|UPDATE\s+public\.|DELETE FROM|transferFunds|issueReward|setWalletBalance)\b/i.test(css)],
  ['focused Atlas checker is registered in package scripts', pkg.scripts['check:run681-atlas-experience'] === 'node scripts/check-run681-atlas-experience.mjs'],
  ['Atlas checker remains in prebuild and release gates preserve boundary → experience → refinement → parity → Testnet readiness order', (() => { const checks = pkg.scripts['prebuild:checks']; const ordered = ['check-run684-mainnet-boundary.mjs','check-run685-world-class-experience.mjs','check-run686-premium-refinement.mjs','check-run689-release-parity.mjs','check-run690-testnet-release-readiness.mjs','test-run690-testnet-preflight.mjs'].map((name) => checks.indexOf(name)); return checks.includes('check-run681-atlas-experience.mjs') && ordered.every((index) => index >= 0) && ordered.every((index, i) => i === 0 || ordered[i - 1] < index) })()],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failed++ }
console.log(`RUN681 Atlas experience: ${checks.length - failed}/${checks.length} passed`)
assert.equal(failed, 0)
