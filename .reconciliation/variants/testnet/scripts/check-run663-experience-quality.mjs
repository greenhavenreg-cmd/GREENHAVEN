import fs from "node:fs"
import path from "node:path"
import assert from "node:assert/strict"

const root = process.cwd()
const specPath = path.join(root, "e2e/phase7-experience-quality.spec.ts")
const packagePath = path.join(root, "package.json")
const spec = fs.readFileSync(specPath, "utf8")
const responsive = fs.readFileSync(path.join(root, "e2e/responsive-screen-review.spec.ts"), "utf8")
const phase6 = fs.readFileSync(path.join(root, "e2e/phase6-performance-accessibility.spec.ts"), "utf8")
const pkg = JSON.parse(fs.readFileSync(packagePath, "utf8"))
const checks = [
  ["public route matrix includes legal and support pages but keeps portal setup protected", ["/terms", "/privacy", "/support"].every((route) => spec.includes(`path: "${route}"`)) && !spec.includes('path: "/portal-setup"') && spec.includes('portal setup remains protected')],
  ["six phone, tablet and desktop viewport classes are covered", ["320", "360", "390", "768", "1024", "1440"].every((width) => spec.includes(`width: ${width}`))],
  ["semantic audit checks duplicate IDs", spec.includes("duplicate IDs")],
  ["semantic audit checks accessible button and link names", spec.includes("visible buttons need accessible names") && spec.includes("visible links need accessible names")],
  ["semantic audit checks programmatic field labels", spec.includes("visible fields need programmatic labels")],
  ["semantic audit checks image alternative text", spec.includes("visible images need alt attributes")],
  ["semantic audit checks heading hierarchy and fragment targets", spec.includes("heading order") && spec.includes("brokenInPageLinks")],
  ["reduced-motion and both color-scheme preferences are exercised", spec.includes('reducedMotion: "reduce"') && spec.includes('colorScheme: "dark"') && spec.includes('colorScheme: "light"')],
  ["support disclosure keyboard interactions are tested", spec.includes('page.keyboard.press("Enter")') && spec.includes('page.keyboard.press("Space")')],
  ["keyboard traversal verifies on-screen focus visibility", spec.includes("keyboard stop") && spec.includes("focusVisible") && spec.includes("visited).toBeGreaterThanOrEqual(5)" )],
  ["external links enforce noopener isolation", spec.includes('a[target="_blank"]') && spec.includes('toHaveAttribute("rel", /noopener/)')],
  ["system theme change is gated to a real QA account configured for System", spec.includes('mode !== "system"') && spec.includes("dedicated authenticated Preview/Testnet QA session")],
  ["authenticated tests use only an explicit isolated QA cookie", spec.includes("GHC_E2E_COOKIE_A") && spec.includes("resolved.isProdTarget") && spec.includes("context.addCookies")],
  ["modal checks require accessible names and operable controls", spec.includes('[role="dialog"][aria-modal="true"]') && spec.includes("modal dialogs need an accessible name") && spec.includes("modal dialogs need at least one operable control")],
  ["notification dialog exercises focus trap, Escape, scroll lock and focus restoration", ["aria-haspopup", "data-dialog-initial-focus", "Shift+Tab", "Escape", "document.body.style.overflow", "toBeFocused"].every((term) => spec.includes(term))],
  ["existing responsive suite retains loading, offline, API-failure and fresh-recovery coverage", ["delayed API responses", "offline and API-failure", "fresh-load recovery", "api-failure-shell"].every((term) => responsive.includes(term))],
  ["existing authenticated responsive screen map remains in the acceptance baseline", ["feed", "discovery", "messages", "profile", "wallet", "settings", "marketplace", "communities"].every((term) => responsive.includes(term))],
  ["existing accessibility suite retains reduced-motion and reconnect announcement checks", phase6.includes("reducedMotion") && phase6.includes("connection restored") && phase6.includes("keyboard focus")],
  ["quality suite has a dedicated package script", pkg.scripts?.["test:e2e:quality"] === "playwright test e2e/phase7-experience-quality.spec.ts"],
]
for (const [label, passed] of checks) {
  assert.equal(passed, true, `FAIL ${label}`)
  console.log(`PASS ${label}`)
}
console.log(`RUN663 experience-quality contract: ${checks.length}/${checks.length} passed`)
