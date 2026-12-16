import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8")
const pageTools = read("../components/ghc/page-tools.tsx")
const wrapper = read("../components/app-wrapper.tsx")
const download = read("../lib/media/download-media.ts")
const css = read("../app/globals.css")
const messages = read("../components/ghc/message-components.tsx")
const postCard = read("../components/ghc/enhanced-post-card.tsx")

assert.match(pageTools, /Copy selected text/)
assert.match(pageTools, /Copy page text/)
assert.match(pageTools, /window\.print\(\)/)
assert.match(pageTools, /copyTextToClipboard/)
assert.match(wrapper, /import \{ PageTools \}/)
assert.ok((wrapper.match(/<PageTools \/>/g) || []).length >= 2, "page tools must be present on public and authenticated routes")
assert.match(download, /credentials:\s*sameOrigin\s*\?\s*"include"\s*:\s*"omit"/)
assert.match(download, /if \(!response\.ok\)/)
assert.match(css, /@media print/)
assert.match(css, /\.gh-page-tools/)
console.log("RUN734 page tools and media-download contract: PASS")
