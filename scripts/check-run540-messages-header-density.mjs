import fs from 'node:fs'
import assert from 'node:assert/strict'

const source = fs.readFileSync('components/ghc/message-screen.tsx', 'utf8')
const checks = [
  ['message header uses a compact opaque surface', /border-b border-border\/50 bg-card px-3 pb-1/.test(source)],
  ['search remains available in the header', /<ConversationSearchBar searchQuery=\{query\}/.test(source)],
  ['six inbox filters remain represented', /const filters: \{ id: InboxFilter; label: string; count\?: number \}\[\]/.test(source) && ['all', 'dms', 'unread', 'requests', 'communities', 'archived'].every((id) => source.includes(`id: "${id}"`))],
  ['filter strip scrolls horizontally rather than wrapping', /overflow-x-auto overscroll-x-contain/.test(source)],
  ['filter tabs retain tab semantics and selected state', /role="tablist"[\s\S]*?role="tab"[\s\S]*?aria-selected=\{filter === f\.id\}/.test(source)],
  ['filter icons have accessible text labels', /<FilterIcon size=\{13\} aria-hidden \/>[\s\S]*?<span>\{f\.label\}<\/span>/.test(source) && /aria-label=\{`\$\{f\.label\}/.test(source)],
  ['keyboard navigation remains available for filter tabs', /e\.key === "ArrowRight"[\s\S]*?e\.key === "ArrowLeft"/.test(source)],
  ['relationship action centre is outside the fixed header', source.indexOf('aria-label="Relationship action centre"') > source.indexOf('</header>')],
  ['legacy expanded filter panel is removed from message header', !source.includes('<FilterPanel')],
  ['filter summary can clear active filters and search', /onClearAll=\{\(\) => \{ setFilter\("all"\); setQuery\(""\) \}\}/.test(source)],
  ['existing conversation data and action handlers remain in this screen', /markConversationRead[\s\S]*?refreshConversations/.test(source)],
]
for (const [name, ok] of checks) {
  assert.ok(ok, name)
  process.stdout.write(`PASS ${name}\n`)
}
process.stdout.write(`RUN540: ${checks.length} checks passed\n`)
