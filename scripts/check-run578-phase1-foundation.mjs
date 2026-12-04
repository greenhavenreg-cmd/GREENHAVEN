import fs from 'node:fs'
import path from 'node:path'

const checks = []
function check(name, condition) {
  checks.push({ name, passed: Boolean(condition) })
}
function read(file) {
  return fs.readFileSync(path.join(process.cwd(), file), 'utf8')
}

const layout = read('app/layout.tsx')
const foundationCss = read('app/gh-design-system.css')
const tokens = read('lib/design-system/tokens.ts')
const legacyDesignSystem = read('lib/design-system.ts')
const primitives = read('components/ghc/design-system/primitives.tsx')
const destinations = read('lib/navigation/destinations.ts')
const legacyTabs = read('lib/navigation/primary-tabs.ts')
const currentContext = read('docs/CURRENT_BUILD_CONTEXT.md')
const audit = read('docs/phase2/RUN578-PHASE1-FOUNDATION-AUDIT.md')
const inventory = read('docs/phase2/RUN579-PLATFORM-DISCOVERY-INVENTORY.md')
const pkg = JSON.parse(read('package.json'))
const sourceTruth = read('docs/SOURCE_OF_TRUTH.md')

check('global CSS loads base globals before canonical foundation', layout.indexOf('"./globals.css"') >= 0 && layout.indexOf('"./globals.css"') < layout.indexOf('"./gh-design-system.css"'))
check('foundation loads before premium overlays', layout.indexOf('"./gh-design-system.css"') < layout.indexOf('"./gh-premium-overhaul.css"'))
check('semantic token contract covers color, spacing, radius, type, motion and layout', ['color:', 'space:', 'radius:', 'type:', 'motion:', 'layout:'].every((key) => tokens.includes(key)))
check('runtime aliases map to existing GreenHaven semantic tokens', ['--background', '--card', '--foreground', '--muted-foreground', '--border', '--primary', '--accent', '--destructive'].every((key) => foundationCss.includes(key)))
check('dark theme semantic aliases are present', foundationCss.includes('.dark {') && foundationCss.includes('--gh-ds-color-canvas: var(--background)'))
check('foundation primitives are opt-in and do not restyle all legacy surfaces', foundationCss.includes('[data-gh-foundation]') && foundationCss.includes('.gh-ds-surface'))
check('foundation controls meet 44px minimum interaction dimensions', foundationCss.includes('--gh-ds-control-min-height: 2.75rem') && foundationCss.includes('min-block-size: var(--gh-ds-control-min-height)') && foundationCss.includes('min-inline-size: var(--gh-ds-control-min-height)'))
check('focus indicator has a semantic fallback when legacy ring token is absent', foundationCss.includes('var(--ring, var(--gh-ds-color-accent))'))
check('high-contrast preference is supported', foundationCss.includes('@media (prefers-contrast: more)'))
check('forced-colors mode preserves surface boundaries and focus visibility', foundationCss.includes('@media (forced-colors: active)') && foundationCss.includes('outline: 2px solid Highlight'))
check('reduced-motion preference is respected by foundation components', foundationCss.includes('@media (prefers-reduced-motion: reduce)'))
check('page, section, surface, metric and state primitives exist', ['FoundationPage', 'FoundationSectionHeading', 'FoundationSurface', 'FoundationMetric', 'FoundationState'].every((name) => primitives.includes(`function ${name}`)))
check('legacy design-system exports remain and canonical tokens are re-exported', legacyDesignSystem.includes('export const space') && legacyDesignSystem.includes('export const buttonClass') && legacyDesignSystem.includes('export { designTokens }'))
check('mounted app shell imports canonical destination catalogue', read('components/ghc/app.tsx').includes('@/lib/navigation/destinations'))
check('divergent legacy primary tabs are explicitly deprecated', legacyTabs.includes('@deprecated') && legacyTabs.includes('lib/navigation/destinations.ts'))
check('canonical destination aliases and truthful status vocabulary remain', destinations.includes('DESTINATION_ALIASES') && ['ACTIVE', 'BETA', 'COMING_SOON', 'UNAVAILABLE'].every((value) => destinations.includes(value)))
check('current build context matches package version and identifies the user-designated RUN624 baseline and RUN625 candidate', currentContext.includes(`Current source version:** \`${pkg.version}\``) && new RegExp('Current review candidate: RUN\\d+ \\(`gh-connect@' + pkg.version.replaceAll('.', '\\.') + '`\\)').test(currentContext) && currentContext.includes('RUN624') && currentContext.includes('RUN625') && currentContext.includes('acceptance remains open'))
check('source-of-truth document identifies the user-designated RUN624 baseline and RUN625 review candidate', sourceTruth.includes('gh-connect@' + pkg.version) && sourceTruth.includes('RUN624') && sourceTruth.includes('RUN625') && sourceTruth.includes('does not replace the user-designated RUN624 baseline'))
check('Phase 1 audit documents scope and open work', audit.includes('Remaining Phase 1 work') && audit.includes('No database schema'))
check('RUN579 platform inventory records page, layout, API, service and CSS scope', inventory.includes('Page files') && inventory.includes('API route distribution') && inventory.includes('Ecosystem service registry status') && inventory.includes('CSS source inventory'))

const failed = checks.filter((item) => !item.passed)
for (const item of checks) console.log(`${item.passed ? 'PASS' : 'FAIL'} RUN578 Phase 1: ${item.name}`)
console.log(`RUN578 Phase 1 foundation: ${checks.length - failed.length}/${checks.length} controls passed.`)
if (failed.length) process.exit(1)
