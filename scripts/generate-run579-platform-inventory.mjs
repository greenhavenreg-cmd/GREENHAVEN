import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const walk = (dir) => {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(full) : [full]
  })
}
const rel = (file) => path.relative(root, file).split(path.sep).join('/')
const appFiles = walk(path.join(root, 'app')).map(rel)
const routeFiles = appFiles.filter((file) => /\/route\.[cm]?[jt]sx?$/.test(file))
const pageFiles = appFiles.filter((file) => /\/(page|layout)\.[cm]?[jt]sx?$/.test(file))
const pages = pageFiles.filter((file) => /\/page\.[cm]?[jt]sx?$/.test(file))
const layouts = pageFiles.filter((file) => /\/layout\.[cm]?[jt]sx?$/.test(file))
const routeGroups = new Map()
for (const file of routeFiles) {
  const parts = file.split('/')
  const group = parts[2] === 'api' ? (parts[3] ?? '(root)') : '(non-api)'
  routeGroups.set(group, (routeGroups.get(group) ?? 0) + 1)
}
const servicesFile = path.join(root, 'lib/navigation/service-registry.ts')
const servicesSource = fs.readFileSync(servicesFile, 'utf8')
const serviceBlocks = [...servicesSource.matchAll(/\{\s*id:\s*"([^"]+)"[\s\S]*?status:\s*"(ACTIVE|BETA|COMING_SOON|UNAVAILABLE)"[\s\S]*?\n\s*\},?/g)]
const serviceCounts = Object.fromEntries(['ACTIVE','BETA','COMING_SOON','UNAVAILABLE'].map((status) => [status, serviceBlocks.filter((match) => match[2] === status).length]))
const cssFiles = walk(root).filter((file) => file.endsWith('.css') && !rel(file).startsWith('node_modules/')).map(rel)
const report = [
  '# RUN579 — Platform Discovery Inventory',
  '',
  '**Baseline:** RUN578 archive, based on RUN576 source.',
  '**Purpose:** source-tree inventory for Phase 1 reconstruction planning. Counts do not imply runtime reachability, production availability, or feature completeness.',
  '',
  '## 1. App Router source inventory',
  '',
  `- App source files: **${appFiles.length}**`,
  `- Page files: **${pages.length}**`,
  `- Layout files: **${layouts.length}**`,
  `- Route handlers: **${routeFiles.length}**`,
  '',
  '### Page files',
  ...pages.sort().map((file) => `- \`${file}\``),
  '',
  '### Layout files',
  ...layouts.sort().map((file) => `- \`${file}\``),
  '',
  '## 2. API route distribution',
  '',
  '| API domain group | Route handlers |',
  '|---|---:|',
  ...[...routeGroups.entries()].filter(([group]) => group !== '(non-api)').sort((a,b) => a[0].localeCompare(b[0])).map(([group,count]) => `| ${group} | ${count} |`),
  '',
  '## 3. Ecosystem service registry status',
  '',
  '| Registry status | Entries detected |',
  '|---|---:|',
  ...Object.entries(serviceCounts).map(([status,count]) => `| ${status} | ${count} |`),
  '',
  'The service registry is metadata, not proof that a destination is fully implemented. Keep ACTIVE/BETA/COMING_SOON/UNAVAILABLE semantics truthful.',
  '',
  '## 4. CSS source inventory',
  '',
  `- CSS files: **${cssFiles.length}**`,
  ...cssFiles.sort().map((file) => `- \`${file}\``),
  '',
  '## 5. Required next traceability work',
  '',
  '- Resolve mounted destinations from the app shell and navigation state transitions.',
  '- Trace each destination to its page/component owner and lazy-loading boundary.',
  '- Trace each screen to hooks, domain services, API handlers, RPCs, tables, storage, realtime and background work.',
  '- Record authn/authz rules, data classification, owner scope and public/private visibility.',
  '- Distinguish live/released, beta, planned, disabled and internal/admin surfaces.',
  '- Add visual, keyboard, screen-reader, responsive and performance acceptance evidence per screen.',
  '',
  '## 6. Limitations',
  '',
  'This report is generated from file paths and a conservative service-registry source scan. It does not claim all listed pages are mounted, all APIs are called, or all services are production-ready.'
]
fs.mkdirSync(path.join(root, 'docs/phase2'), { recursive: true })
fs.writeFileSync(path.join(root, 'docs/phase2/RUN579-PLATFORM-DISCOVERY-INVENTORY.md'), `${report.join('\n')}\n`)
console.log(`RUN579 inventory generated: ${pages.length} pages, ${layouts.length} layouts, ${routeFiles.length} route handlers, ${cssFiles.length} CSS files.`)
console.log(`Service registry status counts: ${JSON.stringify(serviceCounts)}`)
