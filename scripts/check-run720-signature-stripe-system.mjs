import fs from 'node:fs'
const css = fs.readFileSync('app/gh-signature-stripes-run720.css', 'utf8')
const layout = fs.readFileSync('app/layout.tsx', 'utf8')
const required = [
  ['Signature stripe stylesheet is imported once', (layout.match(/gh-signature-stripes-run720\.css/g) || []).length === 1],
  ['Presentation layer is scoped to the active Atlas shell', css.includes('.gh-app-shell[data-gh-experience="atlas-v4"]')],
  ['Core service modules have coordinated accents', ['feed','wallet','rewards','membership','messages','communities','marketplace','discovery'].every((id) => css.includes(`data-gh-module="${id}"`))],
  ['Service ecosystem modules have coordinated accents', ['education','events','jobs','transport','hospitality'].every((id) => css.includes(`data-gh-module="${id}"`))],
  ['Stripe bands use aligned emerald, secondary and gold segments', css.includes('var(--gh-module-accent, var(--gh-stripe-emerald)) 0 56%') && css.includes('var(--gh-module-accent-2, var(--gh-stripe-mint)) 56% 78%') && css.includes('var(--gh-module-accent-3, var(--gh-stripe-gold)) 78% 91%')],
  ['Stripes are decorative and do not intercept interaction', css.includes('pointer-events: none')],
  ['Existing action and status colours are preserved', css.includes('Buttons stay legible') && !/background(?:-color)?\s*:\s*#(?:ef4444|22c55e|f59e0b)/i.test(css)],
  ['Reduced-motion and mobile refinements are present', css.includes('prefers-reduced-motion: reduce') && css.includes('max-width: 639px')],
]
let failed = 0
for (const [label, ok] of required) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failed++ }
console.log(`\n${required.length - failed}/${required.length} checks passed`)
if (failed) process.exitCode = 1
