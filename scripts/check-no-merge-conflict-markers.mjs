#!/usr/bin/env node
import { resolve } from "node:path"
import { scanMergeConflictMarkers } from "./lib/merge-conflict-marker-scan.mjs"

const result = scanMergeConflictMarkers(resolve("."))
if (result.markers.length) {
  console.error(`FAIL unresolved merge-conflict markers: ${result.markers.length}`)
  for (const marker of result.markers.slice(0, 100)) console.error(`${marker.file}:${marker.line}: ${marker.marker}`)
  process.exit(1)
}
console.log(`PASS no active merge-conflict markers across ${result.scannedFiles} source/config/document files`)
