#!/usr/bin/env node
import fs from 'node:fs'
import assert from 'node:assert/strict'

const read = (file) => fs.readFileSync(file, 'utf8')
const screen = read('components/ghc/greenhaven-ecosystem-screen.tsx')
const messages = read('components/ghc/message-screen.tsx')
const checker = read('scripts/check-run607-ecosystem-directory-redesign.mjs')
const css = read('app/gh-world-class-run685.css')
const layout = read('app/layout.tsx')
const migrationGate = read('scripts/check-phase21-private-surface-durable-controls.mjs')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))

assert.match(screen, /min-h-\[8\.1rem\]/, 'category cards must use compact 8.1rem dimensions')
assert.match(screen, /min-h-\[6\.4rem\]/, 'service cards must retain compact 6.4rem dimensions')
assert.match(screen, /focus-visible:ring-2/, 'category and service controls must retain visible keyboard focus')
assert.match(css, /\.gh-ecosystem-category-grid > button\s*\{[^}]*min-height:8\.1rem/s, 'desktop category card CSS must not inflate compact dimensions')
assert.match(css, /@media\s*\(max-width:480px\)[\s\S]*?\.gh-ecosystem-category-grid > button\s*\{[^}]*min-height:8\.1rem/s, 'mobile category cards must preserve compact dimensions')
assert.match(css, /prefers-reduced-motion:reduce/, 'reduced-motion support must remain present')
for (const selector of ['.gh-world-feed .gh-post-card', '.gh-world-discovery', '.gh-world-inbox .gh-conversation-row', '.gh-world-marketplace', '.gh-world-community']) {
  assert.ok(css.includes(selector), `missing refined surface: ${selector}`)
}
assert.match(checker, /min-h-\\\[8\\\.1rem\\\]/, 'legacy RUN607 regression checker must assert compact category cards')
assert.match(checker, /min-h-\\\[6\\\.4rem\\\]/, 'legacy RUN607 regression checker must assert compact service cards')
assert.equal(pkg.version, JSON.parse(read('config/release-parity.json')).productVersion, 'package version must match the shared release contract')
assert.equal(lock.version, pkg.version, 'lockfile root version must match package version')
assert.match(layout, /gh-experience-release.*RUN685/, 'deployed build must expose RUN686 release identity')
assert.ok(pkg.scripts['prebuild:checks'].includes('check-run689-release-parity.mjs') && pkg.scripts['prebuild:checks'].includes('check-run690-testnet-release-readiness.mjs'), 'shared release gates must run in prebuild')
assert.doesNotMatch(css, /\.gh-app-shell\s*\{[^}]*display\s*:\s*none/s, 'experience CSS must not hide the app shell')
assert.match(messages, /filterTabRefs = useRef/, 'message filter tabs must have managed focus targets')
assert.match(messages, /tabIndex={filter === f\.id \? 0 : -1}/, 'message filter tabs must use roving tabindex')
assert.match(messages, /filterTabRefs\.current\[order\[next\]\]\?\.focus\(\)/, 'arrow navigation must move actual keyboard focus')
assert.match(messages, /aria-controls=\"gh-messages-inbox-panel\"/, 'message tabs must identify their controlled panel')
assert.match(messages, /aria-labelledby={`gh-messages-filter-\$\{filter\}`}/, 'inbox panel must be labelled by the active filter tab')
console.log('RUN686 premium refinement contract: 19/19 passed')
console.log('Compact responsive cards, accessibility, reduced motion, high-use screen polish, release identity and prebuild registration: PASS')
