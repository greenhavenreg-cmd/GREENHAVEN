import fs from 'node:fs'
import path from 'node:path'

const ignoredDirectories = new Set([
  '.git', '.next', '.vercel', '.reconciliation', 'node_modules',
  'coverage', 'dist', 'build', 'out', 'playwright-report', 'test-results',
])
const textExtensions = new Set([
  '.json', '.jsonc', '.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx',
  '.css', '.scss', '.sass', '.less', '.html', '.htm', '.md', '.mdx',
  '.txt', '.csv', '.yml', '.yaml', '.toml', '.sql', '.sh', '.bash',
  '.ps1', '.xml', '.env', '.example', '.properties', '.ini', '.conf',
])

export function scanForMergeConflictMarkers(root) {
  const findings = []
  let filesScanned = 0
  function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue
      const absolute = path.join(directory, entry.name)
      if (entry.isDirectory()) { walk(absolute); continue }
      if (!entry.isFile()) continue
      const extension = path.extname(entry.name).toLowerCase()
      if (!textExtensions.has(extension) && !entry.name.startsWith('.env')) continue
      if (fs.statSync(absolute).size > 5 * 1024 * 1024) continue
      const content = fs.readFileSync(absolute, 'utf8')
      if (content.includes('\0')) continue
      filesScanned += 1
      let insideConflict = false
      for (const [index, line] of content.split(/\r?\n/).entries()) {
        if (/^\s*<<<<<<<(?:\s|$)/.test(line)) {
          findings.push({ file: path.relative(root, absolute), line: index + 1, marker: '<<<<<<<' })
          insideConflict = true
        } else if (/^\s*\|\|\|\|\|\|\|(?:\s|$)/.test(line)) {
          findings.push({ file: path.relative(root, absolute), line: index + 1, marker: '|||||||' })
          insideConflict = true
        } else if (insideConflict && /^\s*=======$/.test(line)) {
          findings.push({ file: path.relative(root, absolute), line: index + 1, marker: '=======' })
        } else if (/^\s*>>>>>>>(?:\s|$)/.test(line)) {
          findings.push({ file: path.relative(root, absolute), line: index + 1, marker: '>>>>>>>' })
          insideConflict = false
        }
      }
    }
  }
  walk(root)
  return { findings, filesScanned }
}
