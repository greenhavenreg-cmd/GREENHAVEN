#!/usr/bin/env node
import { readFileSync } from "node:fs"
const read = (p) => readFileSync(p, "utf8")
const report = read("app/api/research/projects/[id]/advanced-report/route.ts")
const workspace = read("app/api/research/projects/[id]/workspace/route.ts")
const ui = read("components/field/research-workspace-activity.tsx")
const studio = read("components/field/research-studio-client.tsx")
const invite = read("app/api/research/projects/[id]/members/route.ts")
const member = read("app/api/research/projects/[id]/members/[memberId]/route.ts")
const checks = [
  ["Advanced report requires authentication and durable fail-closed rate limits", report.includes("resolveAuthenticatedUser") && report.includes("onUnavailable: \"deny\"")],
  ["Advanced report verifies project analytics permission", report.includes("authorizeResearchProject(id, auth.userId, \"analytics.read\")")],
  ["Advanced report requires server-resolved Research Pro entitlement", report.includes("hasPremiumServiceEntitlement(auth.userId, \"research_report_export\")")],
  ["Cross-tabs use only single-choice and dropdown questions", report.includes('["single_choice", "dropdown"]')],
  ["Cross-tab category values must match the project form options", report.includes("allowedA.has(va)") && report.includes("allowedB.has(vb)")],
  ["Analysis is bounded to four questions and 20,000 responses", report.includes("slice(0, 4)") && report.includes("MAX_ROWS = 20_000")],
  ["Cross-tab cells below five respondents are suppressed", report.includes("MIN_CELL = 5") && report.includes("if (count < MIN_CELL) continue")],
  ["Advanced report never selects response IDs or free-text answers", report.includes('select: "answers,submitted_at"') && !report.includes('select: "id,answers')],
  ["Advanced CSV neutralizes spreadsheet formulas and quotes cells", report.includes("csvCell") && report.includes("guarded.replace")],
  ["Research workspace reads require an active project capability", workspace.includes("authorizeResearchProject(id, auth.userId, \"responses.read\")")],
  ["Workspace activity exposes a bounded event list", workspace.includes("limit=50") && workspace.includes("safeDetails")],
  ["Workspace note writes require owner/editor authority", workspace.includes('access.role !== "owner" && access.role !== "editor"')],
  ["Workspace notes are bounded and rate limited", workspace.includes("clean(parsed.value.note, 1200)") && workspace.includes("20, 60 * 60_000")],
  ["Workspace UI supports shared notes and read-only collaborators", ui.includes("Add a team note") && ui.includes("Read-only workspace")],
  ["Research Studio mounts collaborative workspace activity", studio.includes("<ResearchWorkspaceActivity")],
  ["Member invitations write activity events", invite.includes('action: "member.invited"') && invite.includes("gh_research_audit_events")],
  ["Member role and lifecycle changes write activity events", member.includes('action: `member.${action}`') && member.includes("gh_research_audit_events")],
  ["Advanced cross-tab export is visible only to Premium Research users", studio.includes("premiumResearchExport && activeProject") && studio.includes("advanced-report")],
]
let failed = 0
for (const [name, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${name}`); if (!ok) failed++ }
console.log(`RUN629 Research collaboration and advanced report: ${checks.length - failed}/${checks.length} checks passed`)
if (failed) process.exit(1)
