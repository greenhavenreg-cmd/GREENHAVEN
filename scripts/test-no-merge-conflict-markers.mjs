#!/usr/bin/env node
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { scanForMergeConflictMarkers } from './lib/merge-conflict-marker-scan.mjs'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'greenhaven-conflict-guard-'))
try {
  const start = '<'.repeat(7) + ' HEAD'
  const separator = '='.repeat(7)
  const end = '>'.repeat(7) + ' feature-branch'
  fs.mkdirSync(path.join(root, 'src'), { recursive: true })
  fs.mkdirSync(path.join(root, '.reconciliation', 'variants', 'main'), { recursive: true })
  fs.writeFileSync(path.join(root, 'src', 'clean.ts'), 'export const ok = true\n')
  fs.writeFileSync(path.join(root, '.reconciliation', 'variants', 'main', 'historical.ts'), `${start}\nold\n${separator}\nnew\n${end}\n`)
  let result = scanForMergeConflictMarkers(root)
  assert.equal(result.findings.length, 0, 'historical reconciliation snapshots must not be treated as build input')

  fs.writeFileSync(path.join(root, 'src', 'broken.json'), `\n${start}\n{}\n${separator}\n{}\n${end}\n`)
  result = scanForMergeConflictMarkers(root)
  assert.deepEqual(result.findings.map((x) => x.marker), ['<<<<<<<', '=======', '>>>>>>>'])
  assert.equal(result.findings[0].file, path.join('src', 'broken.json'))
  console.log('PASS merge-conflict guard regression: 4 assertions')
} finally {
  fs.rmSync(root, { recursive: true, force: true })
}
