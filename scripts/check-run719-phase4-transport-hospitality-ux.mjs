import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const screen = read('components/ghc/transport-hospitality-discovery-screen.tsx')
const shell = read('components/ghc/greenhaven-ecosystem-screen.tsx')
const registry = read('lib/navigation/service-registry.ts')
const checks = [
  ['Transport and hospitality screen is mounted', shell.includes('TransportHospitalityDiscoveryScreen') && shell.includes('focusId === "transport"') && shell.includes('focusId === "hospitality"')],
  ['Road, rail, air, sea and logistics route to transport overview', ['"road"', '"rail"', '"air"', '"sea"', '"logistics"'].every((id) => shell.includes(id))],
  ['Hotel, accommodation, reservation and travel route to hospitality overview', ['"hotels"', '"accommodation"', '"reservations"', '"travel"'].every((id) => shell.includes(id))],
  ['Both overviews explicitly remain Coming Soon', screen.includes('data-gh-release-status="coming-soon"') && screen.includes('Coming soon')],
  ['No fake provider inventory or bookable action is presented', screen.includes('No sample inventory is shown') && screen.includes('no booking or shipment can be created') && !/onClick=\{[^}]*book/i.test(screen)],
  ['Transport service remains non-active in canonical registry', /id: "transport",[\s\S]{0,260}status: "COMING_SOON"/.test(registry)],
  ['Logistics service remains non-active in canonical registry', /id: "logistics",[\s\S]{0,220}status: "COMING_SOON"/.test(registry)],
  ['Hospitality booking services remain non-active in canonical registry', ['hotels', 'accommodation', 'reservations', 'travel'].every((id) => new RegExp(`id: "${id}",[\\s\\S]{0,220}status: "COMING_SOON"`).test(registry))],
  ['Back navigation is present', screen.includes('onClick={onBack}') && screen.includes('aria-label="Back to services"')],
  ['Responsive layout and safe-area padding are present', screen.includes('sm:grid-cols-2') && screen.includes('env(safe-area-inset-bottom')],
]
let failed = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`)
  if (!ok) failed++
}
console.log(`\n${checks.length - failed}/${checks.length} checks passed`)
if (failed) process.exitCode = 1
