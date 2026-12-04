#!/usr/bin/env node
/** RUN542: compact community navigation, stable scrolling and bounded list rendering. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (path) => readFileSync(path, 'utf8')
const directory = read('components/ghc/communities-screen.tsx')
const hub = read('components/ghc/premium-community-hub.tsx')
const card = read('components/ghc/group-card.tsx')
const filters = read('components/ghc/filtering/filter-panel.tsx')
const release = read('lib/app-release.ts')
const pkg = JSON.parse(read('package.json'))
const checks = [
  ['community directory search remains immediately available', /persistentContent=\{<div className="relative">[\s\S]*<GHCSearchField/.test(directory)],
  ['community search uses a compact mobile control height', /min-h-10 w-full rounded-xl border border-border bg-card/.test(directory)],
  ['directory navigation is outside the collapsible filter workspace', directory.indexOf('data-community-directory-tabs="true"') > directory.indexOf('</FilterPanel>')],
  ['all four directory destinations remain available at a glance', ['my', 'managed', 'invitations', 'discover'].every((tab) => directory.includes(`directory === "${tab}"`))],
  ['directory tabs retain accessible tab semantics and keyboard navigation', /role="tablist"[\s\S]*onKeyDown=/.test(directory) && /role="tab"/.test(directory) && /ArrowLeft/.test(directory) && /ArrowRight/.test(directory)],
  ['advanced community facets remain explicitly collapsible', /aria-expanded=\{expanded\}/.test(filters) && /hidden=\{!expanded\}/.test(filters)],
  ['topic, privacy, attention and sorting filters remain in place', /categories\.map/.test(directory) && /privacyFilterLabel/.test(directory) && /communityAttentionFilter/.test(directory) && /value="unread"/.test(directory)],
  ['active filter summary and clear-all action are preserved', /<FilterSummary/.test(directory) && /onClearAll=/.test(directory)],
  ['directory retains a single stable native scroll owner', /gh-scroll-stable min-h-0 flex-1 overflow-y-auto/.test(directory) && /onScroll=\{onHeaderScroll\}/.test(directory)],
  ['community detail hub uses a compact responsive cover and grouped secondary navigation', /h-24 overflow-hidden/.test(hub) && /More community sections/.test(hub) && /PRIMARY_HUB_TAB_IDS/.test(hub)],
  ['community detail content retains one native scroll region', /gh-scroll-stable min-h-0 flex-1 overflow-y-auto/.test(hub)],
  ['community cards defer offscreen rendering for long lists', /content-visibility:auto/.test(card) && /contain-intrinsic-size:190px/.test(card)],
  ['community cards remain memoized to reduce list rerenders', /export const GroupCard = memo\(GroupCardContent\)/.test(card)],
  ['release identity and focused gate are registered', release.includes(`APP_RELEASE_VERSION = "${pkg.version}"`) && pkg.scripts['check:run542-community-experience'] === 'node scripts/check-run542-community-experience.mjs'],
]
for (const [label, pass] of checks) { assert.ok(pass, label); console.log(`PASS ${label}`) }
console.log(`RUN542 community experience: ${checks.length}/${checks.length} passed`)
