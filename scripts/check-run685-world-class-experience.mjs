import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const root = process.cwd()
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const layout = read('app/layout.tsx')
const shell = read('components/ghc/app.tsx')
const css = read('app/gh-world-class-run685.css')
const modules = {
  ecosystem: read('components/ghc/greenhaven-ecosystem-screen.tsx'),
  profile: read('components/ghc/profile-screen.tsx'),
  messages: read('components/ghc/message-screen.tsx'),
  marketplace: read('components/ghc/marketplace-screen.tsx'),
  wallet: read('features/wallet/wallet-screen.tsx'),
}

assert.match(layout, /gh-world-class-run685\.css/, 'RUN685 stylesheet must load after existing experience layers')
assert.match(layout, /gh-experience-release.*RUN685/, 'RUN685 release marker must be exposed for deployment verification')
assert.ok((shell.match(/data-gh-release="run685"/g) || []).length >= 5, 'all primary shell variants must carry the RUN685 marker')
for (const [name, source] of Object.entries(modules)) {
  assert.ok(source.includes('data-gh-experience="mainnet-run684"') || source.includes('data-gh-design-system="v3"'), `${name} must retain its current experience hook`)
}
for (const selector of [
  '.gh-ecosystem-hero', '.gh-ecosystem-category-grid', '.gh-world-profile-cover',
  '.gh-wallet-shell [aria-label="Wallet balances"]', '.gh-world-inbox > header',
  '.gh-marketplace-listing-grid', '.gh-world-community', '.gh-world-feed .gh-post-card',
  '.gh-bottom-nav', '@media (prefers-reduced-motion:reduce)',
]) assert.ok(css.includes(selector), `missing premium design selector: ${selector}`)
assert.ok(!/\.gh-app-shell\s*\{[^}]*display\s*:\s*none/s.test(css), 'experience layer must not hide the application shell')
assert.ok(!/\b(localStorage|sessionStorage)\b/.test(css), 'design layer must remain presentation-only')
console.log('RUN685 world-class experience contract: PASS')
console.log('Screen surfaces: ecosystem, profile, wallet, messages, marketplace, communities, feed')
console.log('Release marker, stylesheet loading, responsive and reduced-motion contracts: PASS')
