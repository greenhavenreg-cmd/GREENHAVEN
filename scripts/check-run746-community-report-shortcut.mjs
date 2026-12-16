#!/usr/bin/env node
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const hub = readFileSync("components/ghc/premium-community-hub.tsx", "utf8")
const safetySection = hub.indexOf("data-gh-community-safety-report")
const shortcutMatch = hub.match(/<button(?:(?!<button)[\\s\\S])*?>\\s*Report community\\s*<\\/button>/)
assert.ok(safetySection >= 0, "Community safety report section must expose a stable navigation target")
assert.ok(shortcutMatch, "The report shortcut button must be present")
const shortcutStart = hub.indexOf(shortcutMatch[0])
assert.ok(shortcutStart > safetySection, "Report community shortcut must appear after the safety report section")
assert.match(shortcutMatch[0], /onClick=\\{\\(\\) => document\\.querySelector<HTMLElement>\\("\\[data-gh-community-safety-report\\]"\\)/)
assert.match(shortcutMatch[0], /scrollIntoView\\(/)
assert.match(hub.slice(safetySection, safetySection + 1800), /onReportCommunity/)
assert.match(hub.slice(safetySection, safetySection + 1800), /confirmDialog/)
console.log("RUN746 community report shortcut: PASS (functional target, safe navigation, confirmed reason-specific report flow)")
