import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"

const excludedDirectories = new Set([".git", ".next", ".vercel", ".reconciliation", "node_modules", "coverage", "dist", "build", "release-artifacts", "test-results", "playwright-report"])
const scannedExtensions = new Set([".cjs", ".css", ".csv", ".env", ".example", ".html", ".json", ".js", ".jsx", ".md", ".mjs", ".sql", ".svg", ".toml", ".ts", ".tsx", ".txt", ".yml", ".yaml"])
const markerPattern = /^(<<<<<<<(?:\s|$)|=======$|>>>>>>>?(?:\s|$)|\|\|\|\|\|\|\|(?:\s|$))/

export function scanMergeConflictMarkers(root) {
  const markers = []
  let scannedFiles = 0
  function walk(directory) {
    for (const name of readdirSync(directory).sort()) {
      if (excludedDirectories.has(name)) continue
      const absolute = join(directory, name)
      const info = statSync(absolute)
      if (info.isDirectory()) {
        walk(absolute)
        continue
      }
      if (!info.isFile()) continue
      const extension = name.includes(".") ? `.${name.split(".").pop()}` : ".txt"
      if (!scannedExtensions.has(extension)) continue
      const contents = readFileSync(absolute, "utf8")
      scannedFiles += 1
      contents.split(/\r?\n/).forEach((line, index) => {
        if (markerPattern.test(line.trimStart())) markers.push({ file: relative(root, absolute), line: index + 1, marker: line.trim().slice(0, 32) })
      })
    }
  }
  walk(root)
  return { scannedFiles, markers }
}
