#!/usr/bin/env node
import assert from "node:assert/strict"
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { scanMergeConflictMarkers } from "./lib/merge-conflict-marker-scan.mjs"

const root = mkdtempSync(join(tmpdir(), "greenhaven-conflict-guard-"))
try {
  mkdirSync(join(root, "src"), { recursive: true })
  writeFileSync(join(root, "src", "clean.ts"), "export const clean = true\n")
  assert.equal(scanMergeConflictMarkers(root).markers.length, 0)
  writeFileSync(join(root, "src", "conflict.ts"), "<<<<<<< HEAD\nconst broken = true\n=======\nconst other = true\n>>>>>>> branch\n")
  assert.equal(scanMergeConflictMarkers(root).markers.length, 3)
  rmSync(join(root, "src", "conflict.ts"))
  mkdirSync(join(root, ".reconciliation", "variants", "main"), { recursive: true })
  writeFileSync(join(root, ".reconciliation", "variants", "main", "VERIFIED_MANIFEST.txt"), "=======\n")
  assert.equal(scanMergeConflictMarkers(root).markers.length, 0)
  console.log("PASS conflict-marker guard detects active conflicts and ignores archived reconciliation snapshots")
} finally {
  rmSync(root, { recursive: true, force: true })
}
