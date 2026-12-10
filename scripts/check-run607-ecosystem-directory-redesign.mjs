#!/usr/bin/env node
import fs from 'node:fs'
const read = (path) => fs.readFileSync(path, 'utf8')
const screen = read('components/ghc/greenhaven-ecosystem-screen.tsx')
const registry = read('lib/navigation/service-registry.ts')
const checks = [
  ['service categories are presented as navigable folders', /function CategoryCard/.test(screen) && /setActiveCategory\(category\.id\)/.test(screen)],
  ['service folder view supports a direct return to categories', /Back to all categories/.test(screen) && /setActiveCategory\(null\)/.test(screen)],
  ['category and service grids reflow from two to three to four columns', /grid-cols-2[^\n]*sm:grid-cols-3[^\n]*lg:grid-cols-4/.test(screen) && /grid-cols-2[^\n]*sm:grid-cols-3[^\n]*lg:grid-cols-4/.test(screen)],
  ['cards have consistent compact dimensions and accessible focus states', /min-h-\[8\.1rem\]/.test(screen) && /min-h-\[6\.4rem\]/.test(screen) && /focus-visible:ring-2/.test(screen)],
  ['search remains available in both category and service views', /placeholder="Search services"/.test(screen) && /searchServices\(query\)/.test(screen)],
  ['developer-only Pi capability diagnostics are not exposed in the directory', !/PiPlatformCapabilitiesCard|PiStakingStatusNote|Detected environment|Pi × GreenHaven capabilities/.test(screen)],
  ['Coming Soon details are concise and do not expose internal work plans', /This service is not available yet/.test(screen) && !/getServiceUpgradePlan|upgrade tracks|engineering workstreams|Release gate|Preparation roadmap/.test(screen)],
  ['all service statuses remain sourced from the canonical registry', /ECOSYSTEM_SERVICES/.test(registry) && /isInteractiveStatus\(service\.status\)/.test(screen) && /destination: \{ kind: "none" \}/.test(registry)],
  ['active destinations and service-specific screens remain connected', /openService\(service\.id\)/.test(screen) && /EventsDiscoveryScreen/.test(screen) && /ServicesDirectoryScreen/.test(screen) && /CharityImpactScreen/.test(screen)],
  ['directory does not change financial, payment or wallet authority', !/ghc_transactions|createPayment|executeSpend|transferFunds|mintGhc/i.test(screen)],
]
let failed = 0
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} RUN607: ${name}`); if (!ok) failed++ }
console.log(`\nRUN607 Ecosystem directory redesign: ${checks.length - failed}/${checks.length} passed`)
if (failed) process.exit(1)
