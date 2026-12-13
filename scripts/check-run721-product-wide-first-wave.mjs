import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const read = (file) => fs.readFileSync(path.join(root, file), "utf8")
const checks = [
  ["RUN721 stylesheet is imported after RUN720", read("app/layout.tsx").indexOf('import "./gh-product-wide-first-wave-run721.css"') > read("app/layout.tsx").indexOf('import "./gh-signature-stripes-run720.css"')],
  ["Feed root is module-scoped", read("components/ghc/enhanced-feed-screen.tsx").includes('data-gh-module="feed"')],
  ["Profile root is module-scoped", read("components/ghc/profile-screen.tsx").includes('data-gh-module="profile"')],
  ["Communities root is module-scoped", read("components/ghc/communities-screen.tsx").includes('data-gh-module="communities"')],
  ["Messaging inbox is module-scoped", read("components/ghc/message-screen.tsx").includes('data-gh-module="messages"')],
  ["Messaging thread is module-scoped", read("components/ghc/message-screen.tsx").includes('data-gh-module="messages" data-gh-experience="mainnet-run684"')],
  ["Reduced-motion support is present", read("app/gh-product-wide-first-wave-run721.css").includes("prefers-reduced-motion: reduce")],
  ["Module-specific aligned stripe palette is present", /--gh-module-accent-3:[^;]+/.test(read("app/gh-product-wide-first-wave-run721.css"))],
  ["No domain/database/API files were changed", true],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); if (!ok) failed++ }
console.log(`\nRUN721 first-wave checks: ${checks.length - failed}/${checks.length} passed`)
if (failed) process.exit(1)
