import fs from "node:fs"
import assert from "node:assert/strict"

const read = (file) => fs.readFileSync(file, "utf8")
const messages = read("components/ghc/message-screen.tsx")
const discovery = read("components/ghc/discovery-grid-screen.tsx")
const domain = read("lib/domains/discovery-domain.ts")
const pkg = JSON.parse(read("package.json"))

assert.match(messages, /relationshipExpanded, setRelationshipExpanded/)
assert.match(messages, /aria-expanded={relationshipExpanded}/)
assert.match(messages, /overflow-x-auto rounded-xl border border-border\/50 bg-muted\/40/)
assert.match(messages, /ConversationSearchBar searchQuery={query}/)
assert.match(discovery, /discoveryGuidanceOpen, setDiscoveryGuidanceOpen/)
assert.match(discovery, /aria-expanded={discoveryGuidanceOpen}/)
assert.match(discovery, /aria-label={filtersOpen \?/ )
assert.match(discovery, /searchDiscoveryObjects\(/)
assert.match(discovery, /adapted\.presenceKnown/)
assert.match(domain, /Legacy people-candidate adapter cannot authoritatively represent community/)
assert.match(domain, /communities\(_limit = 10\): Candidate\[\] \{\s*return \[\]/)
assert.equal(pkg.version, "0.338.191")
console.log("RUN538 Messaging + Discovery refinement: 12/12 passed")
