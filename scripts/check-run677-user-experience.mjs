import fs from 'node:fs'
import assert from 'node:assert/strict'

const css = fs.readFileSync(new URL('../app/gh-experience-elite-run677.css', import.meta.url), 'utf8')
const layout = fs.readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8')
const packageJson = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const required = [
  'refined type hierarchy', 'premium page surfaces', 'elevated card language', 'card hover and press feedback',
  'feed column and post separation', 'composer gets a clear', 'media presentation', 'section headers',
  'premium dock', 'active navigation state', 'create action', 'profile cover', 'profile identity hierarchy',
  'profile section navigation', 'conversation rows', 'message bubble readability', 'message composer clarity',
  'community surfaces', 'marketplace listing grid', 'marketplace listing cards', 'marketplace price',
  'wallet financial figures', 'rewards achievement cards', 'membership premium panels', 'onboarding visual calm',
  'inputs and text formatting', 'buttons have consistent', 'status chips and badges', 'sheets, dialogs, and popovers',
  'responsive spacing, safe areas'
]
const checks = []
const check = (name, condition) => checks.push({ name, pass: Boolean(condition) })
check('exactly 30 numbered upgrade sections', (css.match(/\/\* (?:0[1-9]|[12][0-9]|30) —/g) || []).length === 30)
for (const label of required) check(`upgrade present: ${label}`, css.includes(label))
check('stylesheet is loaded after RUN675 layer', layout.indexOf('gh-experience-elite-run677.css') > layout.indexOf('gh-premium-system-v3.css'))
check('package check command registered', packageJson.scripts['check:run677-user-experience'] === 'node scripts/check-run677-user-experience.mjs')
check('dark theme tokens included', css.includes('.dark {') && css.includes('--gh-elite-green: #48d6a2'))
check('reduced motion respected', css.includes('@media (prefers-reduced-motion: reduce)'))
check('high contrast mode supported', css.includes('@media (prefers-contrast: more)'))
check('mobile safe area preserved', css.includes('env(safe-area-inset-bottom'))
check('wallet and marketplace actual surfaces targeted', css.includes('.gh-world-wallet') && css.includes('.gh-marketplace-listing-grid'))
check('presentation-only change declaration present', css.includes('no API, auth, wallet, payment, or data-flow changes'))
const failed = checks.filter(x => !x.pass)
for (const item of checks) console.log(`${item.pass ? 'PASS' : 'FAIL'} ${item.name}`)
console.log(`RUN677 user experience: ${checks.length - failed.length}/${checks.length} checks passed`)
if (failed.length) process.exit(1)
