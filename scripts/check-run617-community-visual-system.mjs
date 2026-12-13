#!/usr/bin/env node
import { readFileSync } from "node:fs"
import { join } from "node:path"

const root = process.cwd()
const hub = readFileSync(join(root, "components/ghc/premium-community-hub.tsx"), "utf8")
const messages = readFileSync(join(root, "components/ghc/message-screen.tsx"), "utf8")
const directory = readFileSync(join(root, "components/ghc/communities-screen.tsx"), "utf8")
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
const checks = [
  ["Community primary destinations lead with Posts, Chat and Members", /id: "board", label: "Posts"[\s\S]*?id: "chat", label: "Chat"[\s\S]*?id: "members", label: "Members"/.test(hub)],
  ["Community tabs retain announcements, discussion, events, resources and About", ["Announcements", "Discussion", "Events", "Resources", "About"].every((label) => hub.includes(`label: "${label}"`))],
  ["Moderator tools remain role-gated and discoverable as Manage", /id: "mod", label: "Manage"/.test(hub) && /item.id !== "mod" \|\| isMod/.test(hub)],
  ["Community cover and identity use a stronger responsive hierarchy", /h-24[\s\S]*?sm:h-36/.test(hub) && /text-xl font-extrabold[\s\S]*?sm:text-2xl/.test(hub)],
  ["Community navigation keeps four primary destinations and groups secondary destinations in More", /PRIMARY_HUB_TAB_IDS[\s\S]*?\["board", "chat", "members", "about"\]/.test(hub) && /More community sections/.test(hub)],
  ["Prototype/developer-facing moderation copy is removed", !/not a demo toggle|governance durability|Server-backed moderation history loaded/i.test(hub)],
  ["Moderation history fallback is honest and user-facing", /Recent history could not be loaded/.test(hub)],
  ["Messages inbox does not reserve empty offline-banner space", /\{isOffline \? \([\s\S]*?\) : null\}/.test(messages)],
  ["Messages title and filters use readable type and touch targets", /gh-type-title text-\[15px\][^\n]*sm:text-lg/.test(messages) && /min-h-10 shrink-0 items-center justify-center gap-1\.5 rounded-full border px-3\.5 text-xs font-semibold/.test(messages)],
  ["Community directory does not expose migration names or durability jargon", !/Phase 10\\.2 database migration|durability signal|bounded directory snapshot/i.test(directory)],
  ["Community directory search limitation is explained in plain language", /Search is currently limited to communities already loaded/.test(directory)],
  ["RUN616 community membership migration remains in source", Object.keys(pkg.scripts || {}).length > 0 && readFileSync(join(root, "supabase/migrations/20261204120000_run616_community_chat_membership_automation.sql"), "utf8").includes("CREATE TRIGGER")],
]
let failed = 0
for (const [label, ok] of checks) {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}`)
  if (!ok) failed++
}
console.log(`RUN617 Community visual system: ${checks.length - failed}/${checks.length} passed`)
if (failed) process.exit(1)
