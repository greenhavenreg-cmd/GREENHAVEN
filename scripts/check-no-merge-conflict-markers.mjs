#!/usr/bin/env node
/** Fail before parsing, installing or compiling when active files contain unresolved merge markers. */
import path from 'node:path'
import { scanForMergeConflictMarkers } from './lib/merge-conflict-marker-scan.mjs'

const root = path.resolve(process.argv[2] || process.cwd())
const { findings, filesScanned } = scanForMergeConflictMarkers(root)
if (findings.length) {
  console.error(`FAIL unresolved Git merge-conflict markers: ${findings.length} marker(s) across ${new Set(findings.map((x) => x.file)).size} active file(s)`)
  for (const finding of findings) console.error(`  ${finding.file}:${finding.line}: ${finding.marker}`)
  process.exit(1)
}
console.log(`PASS no unresolved Git merge-conflict markers in active project files (${filesScanned} text files scanned; historical .reconciliation snapshots excluded)`)
