import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const read = (file) => fs.readFileSync(path.join(root, file), "utf8")
const checks = []
const pass = (name, condition, detail = "") => checks.push({ name, pass: Boolean(condition), detail })
const css = read("app/gh-screen-refinement-run723.css")
const layout = read("app/layout.tsx")
const services = [
  { id: "marketplace", source: "components/ghc/marketplace-screen.tsx", marker: 'data-gh-module="marketplace"' },
  { id: "community-feed", source: "components/ghc/enhanced-feed-screen.tsx", marker: 'data-gh-module="feed"' },
  { id: "wallet", source: "features/wallet/wallet-screen.tsx", marker: 'data-gh-module="wallet"' },
  { id: "jobs", source: "components/ghc/jobs-education-discovery-screen.tsx", marker: 'data-gh-module={kind}' },
  { id: "education", source: "components/ghc/jobs-education-discovery-screen.tsx", marker: 'data-gh-module={kind}' },
  { id: "events", source: "components/ghc/events-discovery-screen.tsx", marker: 'data-gh-module="events"' },
  { id: "transport", source: "components/ghc/transport-hospitality-discovery-screen.tsx", marker: 'data-gh-module={kind}' },
  { id: "hospitality", source: "components/ghc/transport-hospitality-discovery-screen.tsx", marker: 'data-gh-module={kind}' },
  { id: "intellectual-marketplace", source: "components/ghc/greenhaven-ecosystem-screen.tsx", marker: 'data-gh-service-card={service.id}' },
  { id: "charity", source: "components/ghc/charity-impact-screen.tsx", marker: 'data-gh-module="charity"' },
  { id: "messages", source: "components/ghc/message-screen.tsx", marker: 'data-gh-module="messages"' },
  { id: "openmind-ai", source: "components/ghc/greenhaven-ecosystem-screen.tsx", marker: 'data-gh-service-card={service.id}' },
]
for (const service of services) {
  const source = read(service.source)
  const scoped = service.id === "community-feed" ? '[data-gh-module="feed"]' : service.id === "intellectual-marketplace" ? '[data-gh-service-card="intellectual-marketplace"]' : service.id === "openmind-ai" ? '[data-gh-service-card="openmind-ai"]' : `[data-gh-module="${service.id}"]`
  pass(`${service.id}: source marker`, source.includes(service.marker), service.source)
  pass(`${service.id}: scoped refinement`, css.includes(scoped), scoped)
}
pass("Community & Feed: both mounted roots are tagged", read("components/ghc/communities-screen.tsx").includes('data-gh-module="communities"'))
pass("Jobs and Education: record cards have separate hooks", read("components/ghc/jobs-education-discovery-screen.tsx").includes('data-job-card={isJobs ? "true" : undefined}') && read("components/ghc/jobs-education-discovery-screen.tsx").includes('data-course-card={!isJobs ? "true" : undefined}'))
pass("Events: event records have a dedicated hook", read("components/ghc/events-discovery-screen.tsx").includes('data-event-card="true"'))
pass("Transport and Hospitality: capability cards and preview hero are tagged", read("components/ghc/transport-hospitality-discovery-screen.tsx").includes('data-gh-card="planned-capability"') && read("components/ghc/transport-hospitality-discovery-screen.tsx").includes('data-gh-hero="service-preview"'))
pass("Charity: summary and record containers have visual hooks", read("components/ghc/charity-impact-screen.tsx").includes('data-gh-card="impact-summary"') && read("components/ghc/charity-impact-screen.tsx").includes('data-gh-card="impact-records"'))
pass("stylesheet imported after RUN722", layout.indexOf('gh-screen-refinement-run723.css') > layout.indexOf('gh-unified-liquid-experience-run722.css'))
pass("responsive breakpoints present", /max-width:\s*639px/.test(css) && /min-width:\s*1024px/.test(css))
pass("reduced motion supported", /prefers-reduced-motion:\s*reduce/.test(css))
pass("keyboard focus visible", /:focus-visible/.test(css))
pass("44px minimum control target", /min-height:\s*max\(2\.75rem,44px\)/.test(css))
pass("no service behavior or API changes in stylesheet", !/url\(|@import|animation-name|position:\s*fixed/.test(css))
pass("RUN722 source behavior preserved", read("components/ghc/jobs-education-discovery-screen.tsx").includes("sourceUnavailable") && read("components/ghc/transport-hospitality-discovery-screen.tsx").includes('data-gh-release-status="coming-soon"'))

const failures = checks.filter((item) => !item.pass)
console.log(`RUN723 12-service visual refinement contract: ${checks.length - failures.length}/${checks.length} PASS`)
for (const item of checks) console.log(`${item.pass ? "PASS" : "FAIL"} ${item.name}${item.detail ? ` — ${item.detail}` : ""}`)
if (failures.length) process.exitCode = 1
