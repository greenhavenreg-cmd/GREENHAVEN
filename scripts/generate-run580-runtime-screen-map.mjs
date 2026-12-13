import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const shell = read('components/ghc/app.tsx')
const destinations = read('lib/navigation/destinations.ts')
const serviceRegistry = read('lib/navigation/service-registry.ts')
const ids = [...destinations.matchAll(/id:\s*"([^"]+)",\s*label:\s*"([^"]+)",\s*type:\s*"(tab|overlay|service)"/g)]
const panelStarts = [...shell.matchAll(/<div\s+data-gh-tab-panel="([^"]+)"/g)]
const panelMap = new Map(panelStarts.map((match, index) => {
  const start = match.index
  const nextStart = panelStarts[index + 1]?.index ?? shell.length
  const block = shell.slice(start, nextStart)
  const boundary = block.match(/<ScreenBoundary label="([^"]+)"/)
  const suspenseStart = block.indexOf('<Suspense')
  const suspenseBlock = suspenseStart >= 0 ? block.slice(suspenseStart) : block
  const components = [...suspenseBlock.matchAll(/<([A-Z][A-Za-z0-9]+)(?:\s|\/|>)/g)].map((item) => item[1])
  const component = components.find((name) => !['Suspense', 'TabScreenFallback', 'ScreenBoundary'].includes(name))
  return [match[1], { label: boundary?.[1] ?? 'UNRESOLVED', component: component ?? 'UNRESOLVED' }]
}))
const fullScreens = [
  { id: 'wallet', condition: 'walletOpen', label: 'GHC Wallet', component: 'PremiumWalletScreen' },
  { id: 'settings', condition: 'settingsOpen', label: 'Settings', component: 'SettingsScreen' },
  { id: 'marketplace', condition: 'marketplaceOpen', label: 'Marketplace', component: 'MarketplaceScreenLazy' },
  { id: 'ecosystem', condition: 'ecosystemOpen', label: 'GreenHaven Ecosystem', component: 'GreenHavenEcosystemLazy' },
]
const serviceBlocks = [...serviceRegistry.matchAll(/\{\s*id:\s*"([^"]+)"[\s\S]*?status:\s*"(ACTIVE|BETA|COMING_SOON|UNAVAILABLE)"[\s\S]*?\n\s*\},?/g)]
const missingPanels = ids.filter(([, , , type]) => type === 'tab').map(([, id]) => id).filter((id) => !panelMap.has(id))
const missingFlows = fullScreens.filter((flow) => !shell.includes(`if (${flow.condition})`) || !shell.includes(`<${flow.component}`))
if (missingPanels.length || missingFlows.length) {
  console.error('RUN580 runtime screen map failed')
  if (missingPanels.length) console.error(`Catalogue tabs without mounted panels: ${missingPanels.join(', ')}`)
  if (missingFlows.length) console.error(`Full-screen flows not found in shell: ${missingFlows.map((x) => x.id).join(', ')}`)
  process.exit(1)
}
const rows = ids.map(([, id, label, type]) => {
  const panel = panelMap.get(id)
  const flow = fullScreens.find((x) => x.id === id)
  const note = panel ? `Mounted tab panel: ${panel.component} (boundary: ${panel.label})` : flow ? `Full-screen shell branch: ${flow.component} (condition: ${flow.condition})` : id === 'cart' ? 'Visible nav destination; cart state is coordinated through marketplace shell' : id === 'create' ? 'Global composer/create overlay mounted at app-shell level' : 'Catalogue entry; resolve through shell state and destination handler'
  return `| ${id} | ${label} | ${type} | ${note} |`
})
const report = [
  '# RUN580 — Runtime Screen and Destination Trace', '',
  '**Baseline:** RUN579 source tree (`gh-connect@0.338.224`).',
  '**Method:** conservative source inspection of the mounted `components/ghc/app.tsx` shell and canonical destination/service registries.',
  '**Interpretation:** this is a mount/navigation trace, not a claim of end-to-end feature completeness or production availability.', '',
  '## 1. Canonical destinations versus shell owners', '',
  '| Destination | Label | Catalogue type | Runtime evidence |', '|---|---|---|---|', ...rows, '',
  '## 2. Mounted primary tab panels', '',
  '| Tab | Boundary label | Mounted component |', '|---|---|---|',
  ...[...panelMap.entries()].map(([id, item]) => `| ${id} | ${item.label} | \`${item.component}\` |`), '',
  '## 3. Full-screen shell flows', '',
  '| Flow | Shell condition | Component |', '|---|---|---|',
  ...fullScreens.map((flow) => `| ${flow.label} | \`${flow.condition}\` | \`${flow.component}\` |`), '',
  'Onboarding is a separate identity/onboarding gate and is not a primary destination tab.', '',
  '## 4. Service registry status distribution', '',
  '| Status | Entries |', '|---|---:|',
  ...['ACTIVE','BETA','COMING_SOON','UNAVAILABLE'].map((status) => `| ${status} | ${serviceBlocks.filter((x) => x[2] === status).length} |`), '',
  `- Registry entries detected: **${serviceBlocks.length}**.`,
  '- Service status is registry metadata; it must not be interpreted as proof of backend, operational, or commercial readiness.', '',
  '## 5. Traceability still required', '',
  '- Trace each mounted component through its hooks/providers into domain services and API endpoints.',
  '- Trace API handlers into authorization, database/RPC, storage, realtime, and worker dependencies.',
  '- Record role/ownership rules and data sensitivity for every mutation and read path.',
  '- Add user-journey tests for deep links, back behavior, reload, focus restoration, and failure recovery.',
  '- Add browser/device visual and accessibility evidence; static mount tracing does not replace runtime acceptance.', '',
  '## 6. Limits', '',
  '- The parser intentionally reports only statically recognizable shell ownership.',
  '- Nested subviews, modal-only surfaces, conditional feature flags, server-rendered routes, and dynamically selected service focus need separate tracing.',
  '- A component being mounted does not establish that its service is enabled, data is available, or a transaction succeeds.', ''
]
fs.mkdirSync(path.join(root, 'docs/phase2'), { recursive: true })
fs.writeFileSync(path.join(root, 'docs/phase2/RUN580-RUNTIME-SCREEN-MAP.md'), report.join('\n'))
console.log(`RUN580 runtime screen map PASS: ${panelMap.size} tab panels, ${fullScreens.length} full-screen flows, ${ids.length} catalogue destinations, ${serviceBlocks.length} service entries.`)
