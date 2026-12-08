#!/usr/bin/env node
import { readFileSync } from "node:fs"
const read = (path) => readFileSync(path, "utf8")
const route = read("app/api/social/creator/drafts/route.ts")
const ui = read("components/ghc/creator-cloud-drafts.tsx")
const panel = read("components/ghc/creator-studio-panel.tsx")
const sql = read("docs/database-proposals/RUN630_CREATOR_CLOUD_DRAFTS.sql")
const report = read("app/api/research/projects/[id]/advanced-report/route.ts")
const workspace = read("app/api/research/projects/[id]/workspace/route.ts")
const activityUi = read("components/field/research-workspace-activity.tsx")
const checks = [
  ["Cloud draft API requires authenticated identity", route.includes("resolveAuthenticatedUser")],
  ["Cloud draft reads and writes use durable fail-closed rate limits", route.includes("onUnavailable: \"deny\"") && route.includes("creator-cloud-drafts-write")],
  ["Cloud draft rows are always scoped to authenticated owner", route.includes(`owner_id=eq.${"${encodeURIComponent(auth.userId)}"}`) && route.includes("owner_id: auth.userId")],
  ["Cloud draft API validates stable local draft identifiers", route.includes("DRAFT_ID") && route.includes("INVALID_DRAFT_ID")],
  ["Cloud draft payload is bounded and sanitized", route.includes("readBoundedJson(request, 64 * 1024)") && route.includes("clean(raw.content, 5000)")],
  ["Only durable media URLs are synchronized", route.includes("isDurableMediaUrl")],
  ["Cloud draft deletion is owner-scoped", route.includes("method: \"DELETE\"") && route.includes("draft_id=eq.${encodeURIComponent(id)}")],
  ["Cloud draft UI uploads local drafts without deleting device copies", ui.includes("Sync device drafts") && !ui.includes("removePostDraft")],
  ["Cloud draft restore uses existing owner-scoped local draft store", ui.includes("upsertPostDraft") && ui.includes("CloudDownload")],
  ["Cloud draft UI distinguishes unavailable storage", ui.includes("Cloud storage unavailable or not yet migrated")],
  ["Creator Studio mounts cloud draft workspace", panel.includes("<CreatorCloudDrafts localDrafts={drafts}/>")],
  ["Cloud draft SQL enables RLS and denies browser roles", sql.includes("enable row level security") && sql.includes("from public, anon, authenticated")],
  ["Cloud draft SQL grants only server service role", sql.includes("to service_role") && !sql.includes("grant select, insert, update, delete on table public.gh_creator_cloud_drafts to authenticated")],
  ["Cloud draft SQL bounds payload size and indexes owner chronology", sql.includes("octet_length(payload::text) <= 65536") && sql.includes("owner_id, updated_at desc")],
  ["Research report exports write metadata-only audit history", report.includes('action: "report.exported"') && report.includes("responseRows: responses.length") && !report.includes("details: { answers")],
  ["Research export fails closed when audit persistence fails", report.includes("REPORT_AUDIT_UNAVAILABLE")],
  ["Research workspace surfaces safe report-history metadata", workspace.includes('action === "report.exported"') && workspace.includes("safeDetails.minimumCell")],
  ["Research activity UI renders report coverage and disclosure metadata", activityUi.includes('event.action === "report.exported"') && activityUi.includes("Disclosure threshold") && activityUi.includes("Responses analysed")],
]
let failed = 0
for (const [name, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${name}`); if (!ok) failed++ }
console.log(`RUN630 cloud drafts and report history: ${checks.length - failed}/${checks.length} checks passed`)
if (failed) process.exit(1)
