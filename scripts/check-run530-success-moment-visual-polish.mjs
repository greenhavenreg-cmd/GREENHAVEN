import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const css = readFileSync('app/gh-success-moment.css', 'utf8')
const host = readFileSync('components/ghc/success-moment.tsx', 'utf8')
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'))

for (const token of [
  'box-sizing: border-box',
  'max-height: calc(100dvh',
  'overflow-y: auto',
  'border-radius: 1.65rem',
  'width: min(48vw, 10.5rem)',
  'linear-gradient(155deg',
  'box-shadow:',
  '@media (max-height: 620px)',
  '@media (max-width: 360px)',
  '.ghm-banner::after',
  '.ghm-banner-amount { font-size: 1.28rem; }',
]) assert.ok(css.includes(token), `missing visual/layout safeguard: ${token}`)

assert.match(css, /\.ghm-stage::before[\s\S]*?pointer-events: none/)
assert.match(css, /@media \(prefers-reduced-motion: reduce\)/)
assert.match(host, /<div className="ghm-stage">/)
assert.match(host, /aria-modal="true"/)
assert.match(host, /data-dialog-initial-focus/)
assert.equal(pkg.version, '0.338.183')
assert.equal(lock.version, pkg.version)
assert.equal(lock.packages[''].version, pkg.version)
assert.ok(pkg.scripts['verify:static'].includes('check-run530-success-moment-visual-polish.mjs'))

console.log('RUN530 Success Moments visual polish: PASS (19 source assertions)')
