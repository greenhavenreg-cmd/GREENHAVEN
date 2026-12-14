import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const read = (p) => fs.readFileSync(path.join(root, p), "utf8")
const css = read("app/gh-immersive-experience-run725.css")
const layout = read("app/layout.tsx")
const reels = read("components/ghc/short-video-screen.tsx")
const checks = []
const pass = (name, ok, detail = "") => checks.push({ name, ok: Boolean(ok), detail })
pass("RUN725 stylesheet imported after RUN723", layout.indexOf("gh-immersive-experience-run725.css") > layout.indexOf("gh-screen-refinement-run723.css"))
pass("GH Pulse root retains modal semantics and adds scoped hook", /gh-pulse-reels[^\n]*data-gh-module="reels"/.test(reels) && /role="dialog"/.test(reels) && /aria-modal="true"/.test(reels))
for (const hook of ["__header", "__stage", "__player", "__video-hitbox", "__video", "__details", "__creator", "__controls"]) pass(`GH Pulse ${hook} presentation hook`, reels.includes(`gh-pulse-reels${hook}`) && css.includes(`.gh-pulse-reels${hook}`))
pass("Light theme uses pearl surfaces", /--gh-pearl:\s*#f7faf8/.test(css) && /--gh-pearl-card:\s*#ffffff/.test(css))
pass("Dark theme uses deep forest surfaces", /--gh-forest:\s*#071b15/.test(css) && /--gh-forest-card:\s*#102820/.test(css))
for (const moduleName of ["feed", "communities", "messages", "marketplace", "wallet", "jobs", "education", "events", "transport", "hospitality", "charity"]) pass(`${moduleName} retains its service accent identity`, css.includes(`[data-gh-module="${moduleName}"]`))
pass("Dashboard metric treatment is present", css.includes("[data-metric-card]") && css.includes("[data-analytics-card]"))
pass("Reels honours Android safe areas", /safe-area-inset-top/.test(css) && /safe-area-inset-bottom/.test(css))
pass("320px narrow viewport has a dedicated refinement", /max-width:\s*359px/.test(css))
pass("360–639px phone viewport has a dedicated refinement", /max-width:\s*639px/.test(css))
pass("Tablet/desktop video player is centred and bounded", /min-width:\s*640px/.test(css) && /max-width:\s*min\(100%,\s*54rem\)/.test(css))
pass("Keyboard focus remains visible", /:focus-visible/.test(css))
pass("Reduced motion is respected", /prefers-reduced-motion:\s*reduce/.test(css))
pass("Presentation stylesheet contains no API or remote resource hooks", !/fetch\(|@import|url\(/i.test(css))
const failed = checks.filter((c) => !c.ok)
console.log(`RUN725 visual implementation contract: ${checks.length - failed.length}/${checks.length} PASS`)
for (const c of checks) console.log(`${c.ok ? "PASS" : "FAIL"} ${c.name}${c.detail ? ` — ${c.detail}` : ""}`)
if (failed.length) process.exitCode = 1
