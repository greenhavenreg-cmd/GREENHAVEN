import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const walk = (dir) => !fs.existsSync(dir) ? [] : fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name)
  return entry.isDirectory() ? walk(full) : [full]
})
const rel = (file) => path.relative(root, file).split(path.sep).join('/')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const appFiles = walk(path.join(root, 'app')).map(rel)
const routeFiles = appFiles.filter((file) => /\/route\.[cm]?[jt]sx?$/.test(file))
const pageFiles = appFiles.filter((file) => /\/page\.[cm]?[jt]sx?$/.test(file))
const layoutFiles = appFiles.filter((file) => /\/layout\.[cm]?[jt]sx?$/.test(file))
const cssFiles = walk(root).filter((file) => file.endsWith('.css') && !rel(file).startsWith('node_modules/')).map(rel)
const migrationFiles = walk(path.join(root, 'supabase/migrations')).filter((file) => /\.sql$/i.test(file)).map(rel)
const libDirs = fs.readdirSync(path.join(root, 'lib'), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()
const serviceSource = read('lib/navigation/service-registry.ts')
const serviceBlocks = [...serviceSource.matchAll(/\{\s*id:\s*"([^"]+)"[\s\S]*?status:\s*"(ACTIVE|BETA|COMING_SOON|UNAVAILABLE)"[\s\S]*?\n\s*\},?/g)]
const statusCounts = Object.fromEntries(['ACTIVE', 'BETA', 'COMING_SOON', 'UNAVAILABLE'].map((status) => [status, serviceBlocks.filter((entry) => entry[2] === status).length]))
const destinationSource = read('lib/navigation/destinations.ts')
const destinationIds = [...destinationSource.matchAll(/\{ id: "([^"]+)", label: "([^"]+)", type: "(tab|overlay|service)", category: "([^"]+)", status: "([^"]+)" \}/g)].map((entry) => ({ id: entry[1], label: entry[2], type: entry[3], category: entry[4], status: entry[5] }))
const aliasesBlock = destinationSource.match(/export const DESTINATION_ALIASES:[\s\S]*?=\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
const aliases = [...aliasesBlock.matchAll(/^\s*([a-zA-Z0-9_-]+):\s*"([^"]+)"/gm)].map((entry) => [entry[1], entry[2]])
const shell = read('components/ghc/app.tsx')
const panelIds = [...shell.matchAll(/data-gh-tab-panel="([^"]+)"/g)].map((entry) => entry[1])
const bottomNav = [...(destinationSource.match(/BOTTOM_NAV_IDS\s*=\s*\[([^\]]+)\]/)?.[1] ?? '').matchAll(/"([^"]+)"/g)].map((entry) => entry[1])
const domainRows = libDirs.map((name) => {
  const count = walk(path.join(root, 'lib', name)).length
  return { name, count }
})
const apiGroups = new Map()
for (const file of routeFiles) {
  const parts = file.split('/')
  const group = parts[1] === 'api' ? (parts[2] ?? '(root)') : '(non-api)'
  apiGroups.set(group, (apiGroups.get(group) ?? 0) + 1)
}
const sourceTruth = read('docs/SOURCE_OF_TRUTH.md')
const currentContext = read('docs/CURRENT_BUILD_CONTEXT.md')
const report = [
  '# RUN584 — Phase 1 Architecture Authority and Platform Inventory', '',
  '**Package:** `gh-connect@0.338.224`  ',
  '**Input candidate:** RUN583 (review-only)  ',
  '**Accepted user baseline:** RUN547 (`0.338.200`)  ',
  '**Status:** Phase 1 implementation increment; not production certification.', '',
  '## Executive result', '',
  'RUN584 consolidates source-derived platform inventory, navigation authority, service status, domain ownership, design-system contracts and release lineage into one reproducible architecture authority report. It deliberately distinguishes file presence, shell mounting, registry status and production readiness.', '',
  '## 1. Repository topology (source inventory)', '',
  `- App Router source files: **${appFiles.length}**`,
  `- Page files: **${pageFiles.length}**`,
  `- Layout files: **${layoutFiles.length}**`,
  `- API route handlers: **${routeFiles.length}**`,
  `- CSS files: **${cssFiles.length}**`,
  `- Supabase SQL migrations: **${migrationFiles.length}**`,
  `- Top-level lib domains/modules: **${libDirs.length}**`,
  `- Service registry entries detected: **${serviceBlocks.length}**`, '',
  'These counts describe the checked-out source tree. They do not establish runtime use, remote migration application or production availability.', '',
  '### API route distribution', '',
  '| Route group | Source handlers |', '|---|---:|',
  ...[...apiGroups.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, count]) => `| ${name} | ${count} |`), '',
  '### App Router pages and layouts', '',
  '| Kind | Source path |', '|---|---|',
  ...pageFiles.sort().map((file) => `| Page | \`${file}\` |`),
  ...layoutFiles.sort().map((file) => `| Layout | \`${file}\` |`), '',
  '## 2. Navigation authority decision', '',
  '**Canonical source:** `lib/navigation/destinations.ts`.  ',
  '**Mounted shell consumer:** `components/ghc/app.tsx`.  ',
  '**Compatibility-only legacy metadata:** `lib/navigation/primary-tabs.ts` (deprecated; no new consumers).', '',
  'The canonical catalogue owns destination IDs, destination type, category, status, alias resolution and the visible bottom-navigation IDs. The shell owns actual rendering and transition state. These are intentionally separate responsibilities.', '',
  `- Catalogue destinations detected: **${destinationIds.length}**`,
  `- Shell tab panels detected: **${panelIds.length}** (${panelIds.join(', ')})`,
  `- Visible bottom navigation IDs: **${bottomNav.join(', ')}**`,
  `- Deep-link aliases detected: **${aliases.length}**`, '',
  '| Destination | Label | Kind | Category | Registry status |', '|---|---|---|---|---|',
  ...destinationIds.map((item) => `| ${item.id} | ${item.label} | ${item.type} | ${item.category} | ${item.status} |`), '',
  '### Navigation invariants', '',
  '- Matches remains a secondary/deep-link tab; it is not inserted into the visible six-item bottom bar.',
  '- Wallet, Rewards, Membership, Settings, Help, Ecosystem and Create are secondary/overlay destinations, not new primary tabs.',
  '- Marketplace and Cart remain distinct destinations; aliases `store`, `market` and `shop` resolve to Marketplace, not Discover.',
  '- A catalogue status is metadata. The mounted shell must still enforce actual access and availability.',
  '- Alias changes require compatibility tests before removal; never silently redirect a previously supported deep link.', '',
  '## 3. Ecosystem service availability', '',
  '| Status | Entries detected |', '|---|---:|',
  ...Object.entries(statusCounts).map(([status, count]) => `| ${status} | ${count} |`), '',
  'Service status must remain truthful. ACTIVE is not a substitute for backend, payment, support, operational and compliance readiness. BETA requires an explicit limited-release posture. COMING_SOON and UNAVAILABLE must not expose fake operational journeys.', '',
  '## 4. Domain ownership map (first-level source boundaries)', '',
  '| Domain/module | Source files | Initial ownership boundary |', '|---|---:|---|',
  ...domainRows.map(({ name, count }) => `| \`lib/${name}/\` | ${count} | Owns domain-specific rules and contracts; shared cross-domain policy belongs in explicit platform/contracts modules. |`), '',
  'This is a first-level ownership proposal derived from directory boundaries, not a claim that every import already respects the boundary. Cross-domain import and dependency-direction analysis remains a Phase 1 exit item.', '',
  '## 5. Design-system authority', '',
  '- Runtime token aliases: `app/gh-design-system.css`.',
  '- Typed token map: `lib/design-system/tokens.ts`.',
  '- Canonical navigation decision: `docs/architecture/ADR-0001-CANONICAL-NAVIGATION-AUTHORITY.md`.',
  '- Domain ownership and data classification: `docs/phase2/RUN584-PHASE1-DOMAIN-OWNERSHIP-AND-DATA-CLASSIFICATION.md`.',
  '- Opt-in shared primitives: `components/ghc/design-system/primitives.tsx`.',
  '- Foundation stylesheet is loaded after `globals.css` and before premium overlays in `app/layout.tsx`.',
  '- New surfaces opt in with `data-gh-foundation`; existing legacy surfaces are not globally restyled by this increment.',
  '- Theme values alias existing GreenHaven semantic variables; no new brand palette is imposed.',
  '- Touch targets, visible focus, reduced motion, high contrast and forced-colors behavior are explicit foundation contracts.', '',
  '### CSS inventory', '',
  ...cssFiles.sort().map((file) => `- \`${file}\``), '',
  '## 6. Data and backend authority references', '',
  '- Screen-to-data graph: `docs/phase2/RUN581-SCREEN-DATA-DEPENDENCY-TRACE.md` (ten screen roots; source import graph).',
  '- Financial API boundary: `docs/phase2/RUN582-FINANCIAL-API-BOUNDARY-AUDIT.md`.',
  '- Financial route → helper → RPC → migration trace: `docs/phase2/RUN583-FINANCIAL-RPC-SQL-AUTHORITY-TRACE.md`.',
  '- RLS, grants, SECURITY DEFINER, provider verification and service-role claims remain source-level until checked against each target database and runtime secret configuration.',
  '- Migration file presence does not prove applied state. Testnet and Mainnet histories must be reconciled independently before migration promotion.', '',
  '## 7. Authority and release lineage', '',
  '- RUN547 is the accepted user baseline.',
  '- RUN583 is the current input review candidate; RUN584 is a new review candidate derived from it.',
  '- Package version remains `0.338.224`.',
  '- No production database mutation, GitHub push, Vercel deployment, provider payment, secret rotation or scheduler activation is performed by this package.',
  '- Production remains NOT APPROVED until the full release gate is evidenced and the owner explicitly approves promotion.',
  '',
  '## 8. Phase 1 exit gaps (must close before Phase 2 authorization)', '',
  '1. Full mounted-surface inventory for every modal, drawer, nested tab, admin view, public route, worker and feature-flagged branch.',
  '2. Route-to-provider-to-domain-to-API-to-table/RPC/storage/realtime/worker graph for all production-visible destinations (RUN581 is ten-root coverage, not complete coverage).',
  '3. Permission/data-classification matrix covering anonymous, authenticated, owner, buyer, seller, creator, moderator, operator and administrator capabilities.',
  '4. Cross-domain import/dependency-direction audit and documented ownership exceptions.',
  '5. Design-token duplicate and CSS specificity report across all legacy premium styles, with measured dark/light contrast and mobile/desktop visual snapshots.',
  '6. Screen capture baseline for every released destination at mobile/tablet/desktop and light/dark; no browser baseline is claimed here.',
  '7. Target-environment migration history, schema, grants, RLS and RPC ACL reconciliation for Testnet and Mainnet.',
  '8. Exact Node 24.15.0 dependency-backed typecheck, lint, build, unit/contract/E2E, accessibility and performance evidence.',
  '9. Service readiness evidence for every ACTIVE/BETA registry entry, including owner, route, data contract, permission, support and operational monitor.',
  '10. Prioritized P0–P3 backlog with named technical owners, acceptance evidence, rollback and approval boundaries.', '',
  '## 9. Reproduction', '',
  'Run `npm run inventory:run584` to regenerate this report and `npm run audit:run584` to run its authority assertions. The report is intentionally generated from the checked-out source and should be regenerated after route, registry, navigation, migration or domain-topology changes.', '',
  '---', '',
  '**Phase 1 status:** substantially advanced; **not closed**. Phase 2 reconstruction is not authorized by this report alone.'
]
fs.mkdirSync(path.join(root, 'docs/phase2'), { recursive: true })
fs.writeFileSync(path.join(root, 'docs/phase2/RUN584-PHASE1-ARCHITECTURE-AUTHORITY.md'), `${report.join('\n')}\n`)
console.log(`RUN584 architecture authority generated: ${pageFiles.length} pages, ${layoutFiles.length} layouts, ${routeFiles.length} handlers, ${migrationFiles.length} migrations, ${destinationIds.length} destinations, ${serviceBlocks.length} services, ${aliases.length} aliases.`)
