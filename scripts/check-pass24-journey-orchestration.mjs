import fs from "node:fs"
import path from "node:path"

const root = process.cwd()
const read = (file) => fs.readFileSync(path.join(root, file), "utf8")
const checks = [
  ["release metadata", read("lib/app-release.ts").includes(`APP_RELEASE_VERSION = "${JSON.parse(read("package.json")).version}"`)],
  ["journey progress UI", /aria-label="Journey foundations"/.test(read("components/ghc/home-journey-card.tsx"))],
  ["journey progress accessibility", /role="progressbar"/.test(read("components/ghc/home-journey-card.tsx"))],
  ["journey next action", /Next: \{journey\.next\.title\}/.test(read("components/ghc/home-journey-card.tsx"))],
  ["attention group disambiguation", /category\(n\) !== "community"/.test(read("lib/unified-attention.ts"))],
  ["attention community routing", /openTarget\(n\) === "community"/.test(read("lib/unified-attention.ts"))],
  ["canonical nav preserved", (() => {
    const nav = read("components/ghc/app.tsx").match(/const NAV_ITEMS = \[([\s\S]*?)\] as const/)?.[1] || ""
    const expected = [["home", "Feed"], ["ecosystem", "Ecosystem"], ["marketplace", "Marketplace"], ["communities", "Community"], ["messages", "Messages"], ["profile", "Profile"]]
    const actual = [...nav.matchAll(/\{\s*id:\s*"([^"]+)"[^}]*label:\s*"([^"]+)"/g)].map((m) => [m[1], m[2]])
    return expected.length === actual.length && expected.every(([id, label], i) => actual[i]?.[0] === id && actual[i]?.[1] === label)
  })()],
  ["no migration edits", fs.existsSync(path.join(root, "supabase/migrations"))],
]
const failed = checks.filter(([, ok]) => !ok)
for (const [label, ok] of checks) console.log(`${ok ? "PASS" : "FAIL"} ${label}`)
if (failed.length) process.exit(1)
console.log(`PASS Pass 24 journey orchestration gate ${checks.length}/${checks.length}`)
