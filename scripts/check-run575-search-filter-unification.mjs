import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const checks = []
const check = (name, ok) => checks.push({ name, ok: Boolean(ok) })

const field = read('components/ghc/filtering/ghc-search-field.tsx')
const panel = read('components/ghc/filtering/filter-panel.tsx')
check('shared search field uses native search semantics and forwards refs', /forwardRef</.test(field) && /type="search"/.test(field))
check('shared search field applies a bounded 120-character default', /maxLength=\{maxLength \?\? 120\}/.test(field))
check('shared search field defaults autocomplete off and search keyboard hint', /autoComplete=\{autoComplete \?\? "off"\}/.test(field) && /enterKeyHint=\{enterKeyHint \?\? "search"\}/.test(field))
check('shared search field provides accessible fallback label and instrumentation', /aria-label=\{ariaLabel \|\| props\.placeholder \|\| "Search"\}/.test(field) && /data-gh-search-field="true"/.test(field))
check('shared filter workspace clamps invalid counts and announces result changes', /safeActiveCount/.test(panel) && /safeResultCount/.test(panel) && /aria-live="polite" aria-atomic="true"/.test(panel))
check('shared filter workspace can label partial-page counts truthfully', /resultCountLabel/.test(panel))
check('shared filter workspace exposes expanded state and labelled options', /aria-expanded=\{expanded\}/.test(panel) && /aria-controls=\{contentId\}/.test(panel) && /aria-label=\{`\$\{title\} options`\}/.test(panel))

const modules = [
  'components/ghc/discovery-grid-screen.tsx',
  'components/ghc/match-screen.tsx',
  'components/ghc/communities-screen.tsx',
  'components/ghc/connection-request-inbox.tsx',
  'components/ghc/message-screen.tsx',
  'components/ghc/marketplace-screen.tsx',
  'components/ghc/events-discovery-screen.tsx',
  'components/ghc/services-directory-screen.tsx',
  'components/ghc/rewards-centre-screen.tsx',
  'components/ghc/premium-membership-screen.tsx',
  'components/ghc/greenhaven-ecosystem-screen.tsx',
  'components/ghc/global-search.tsx',
]
for (const file of modules) {
  const source = read(file)
  check(`${path.basename(file)} uses canonical search field`, /import \{ GHCSearchField \} from "\.\/filtering\/ghc-search-field"/.test(source) && /<GHCSearchField\b/.test(source))
}
check('events search and category filters share the filter workspace and removable chips', /<FilterPanel[\s\S]*?title="Filter events"[\s\S]*?resultCountLabel="loaded"[\s\S]*?<FilterSummary/.test(read('components/ghc/events-discovery-screen.tsx')))
check('events distinguish an empty loaded page from a fully exhausted search', /hasMore \? \"No matching events in this batch\" : \"No upcoming events found\"/.test(read('components/ghc/events-discovery-screen.tsx')))
check('services distinguish an empty loaded page from a fully exhausted search', /hasMore \? \"No matching services in this batch\" : \"No active service listings found\"/.test(read('components/ghc/services-directory-screen.tsx')))
check('services search and category filters share the filter workspace and removable chips', /<FilterPanel[\s\S]*?title="Filter services"[\s\S]*?resultCountLabel="loaded"[\s\S]*?<FilterSummary/.test(read('components/ghc/services-directory-screen.tsx')))
check('filter workspace remains integrated in communities, matches, marketplace and rewards', ['communities-screen.tsx','match-screen.tsx','marketplace-screen.tsx','rewards-centre-screen.tsx'].every((name) => read(`components/ghc/${name}`).includes('<FilterPanel')))

const failed = checks.filter((item) => !item.ok)
for (const item of checks) console.log(`${item.ok ? 'PASS' : 'FAIL'} ${item.name}`)
console.log(`RUN575 search/filter unification: ${checks.length - failed.length}/${checks.length} passed`)
if (failed.length) process.exitCode = 1
