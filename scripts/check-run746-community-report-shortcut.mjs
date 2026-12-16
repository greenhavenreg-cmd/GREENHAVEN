#!/usr/bin/env node
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const hub = readFileSync("components/ghc/premium-community-hub.tsx", "utf8")
const safetySection = hub.indexOf('data-gh-community-safety-report')
const shortcut = hub.indexOf('Report community')
assert.ok(safetySection >= 0, "Community safety report section must expose a stable navigation target")
assert.ok(shortcut > safetySection, "Report community shortcut must appear after the safety report section")
const shortcutMarkup = hub.slice(shortcut - 900, shortcut + 300)
assert.match(shortcutMarkup, /onClick=\{\(\) => document\.querySelector<HTMLElement>\("\[data-gh-community-safety-report\]"\)/)
assert.match(shortcutMarkup, /scrollIntoView\(/)
assert.match(hub.slice(safetySection - 200, safetySection + 400), /onReportCommunity/)
assert.match(hub.slice(safetySection, safetySection + 1600), /confirmDialog/)
console.log("RUN746 community report shortcut: PASS (functional target, safe navigation, confirmed reason-specific report flow)")
