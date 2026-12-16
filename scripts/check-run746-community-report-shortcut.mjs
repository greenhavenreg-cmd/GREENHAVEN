#!/usr/bin/env node
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const hub = readFileSync("components/ghc/premium-community-hub.tsx", "utf8")
const safetySection = hub.indexOf("data-gh-community-safety-report")
const shortcutLabel = "Report community\\n                </button>"
const labelAt = hub.lastIndexOf(shortcutLabel)
assert.ok(safetySection >= 0, "Community safety report section must expose a stable navigation target")
assert.ok(labelAt > safetySection, "Report community shortcut must appear after the safety report section")
const buttonStart = hub.lastIndexOf("<button", labelAt)
const buttonEnd = hub.indexOf("</button>", labelAt) + "</button>".length
const shortcut = hub.slice(buttonStart, buttonEnd)
assert.ok(shortcut.includes('onClick={() => document.querySelector<HTMLElement>("[data-gh-community-safety-report]")?.scrollIntoView('), "Shortcut must navigate to the safety report controls")
assert.ok(shortcut.includes("scrollIntoView("), "Shortcut must scroll to the safety report controls")
assert.ok(hub.slice(safetySection, safetySection + 1800).includes("confirmDialog"), "Reason-specific reporting must retain explicit confirmation")
console.log("RUN746 community report shortcut: PASS (functional target, safe navigation, confirmed reason-specific report flow)")
