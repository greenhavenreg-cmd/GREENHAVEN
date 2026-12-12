#!/usr/bin/env node
/** Deterministic source ZIP packager. It refuses to create a release archive until Plans 1–5 are closed. */
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, lstatSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { evaluateReleaseGate } from './lib/run699-release-gate.mjs'

const root = process.cwd()
const status = JSON.parse(readFileSync(join(root, 'config/release-plan-status.json'), 'utf8'))
const gate = evaluateReleaseGate(status)
if (!gate.allowed) {
  console.error('RELEASE PACKAGE NOT CREATED: Plans 1–5 are not closed.')
  for (const error of gate.errors) console.error(`BLOCK ${error}`)
  process.exit(2)
}
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
if (pkg.version !== status.packageVersion) throw new Error('package.json version does not match release-plan-status.json')
const excludedDirs = new Set(['.git', '.next', '.vercel', 'node_modules', 'coverage', 'test-results', 'playwright-report', 'release-artifacts'])
const excludedFiles = (name) => name === 'RELEASE-SOURCE-MANIFEST.json' || name === 'SHA256SUMS.txt' || name.endsWith('.zip') || name.endsWith('.log') || (name.startsWith('.env.') && name !== '.env.example') || name === '.env'
const files = []
function walk(dir) {
  for (const name of readdirSync(dir).sort()) {
    if (excludedDirs.has(name)) continue
    const absolute = join(dir, name)
    const rel = relative(root, absolute).split('\\').join('/')
    const info = lstatSync(absolute)
    if (info.isSymbolicLink()) throw new Error(`Refusing to package symbolic link: ${rel}`)
    if (info.isDirectory()) walk(absolute)
    else if (info.isFile() && !excludedFiles(name)) {
      const bytes = readFileSync(absolute)
      files.push({ path: rel, size_bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') })
    }
  }
}
walk(root)
files.sort((a, b) => a.path.localeCompare(b.path))
const manifest = {
  release_id: status.releaseTrain,
  product: 'GREENHAVEN',
  package_name: pkg.name,
  package_version: pkg.version,
  source_repository: 'greenhavenreg-cmd/GREENHAVEN',
  target_branch: 'testnet',
  candidate_status: 'RELEASE_PACKAGE_CREATED_AFTER_PLANS_1_TO_5_CLOSED',
  mainnet_approval: 'NOT_APPROVED',
  database_migrations_applied: false,
  vercel_environment_changes_made: false,
  github_push_or_merge_performed: false,
  files_included_in_manifest: files.length,
  files
}
writeFileSync(join(root, 'RELEASE-SOURCE-MANIFEST.json'), `${JSON.stringify(manifest, null, 2)}\n`)
writeFileSync(join(root, 'SHA256SUMS.txt'), `${files.map((f) => `${f.sha256}  ${f.path}`).join('\n')}\n`)
const outputDir = resolve(root, 'release-artifacts')
mkdirSync(outputDir, { recursive: true })
const archive = join(outputDir, `GREENHAVEN-${pkg.version}-${status.releaseTrain}-TESTNET-RELEASE.zip`)
if (existsSync(archive)) throw new Error(`Refusing to overwrite existing archive: ${archive}`)
const staging = join(root, `.run700-release-staging-${process.pid}`)
mkdirSync(staging, { recursive: true })
try {
  for (const file of files) {
    const destination = join(staging, file.path)
    mkdirSync(resolve(destination, '..'), { recursive: true })
    copyFileSync(join(root, file.path), destination)
  }
  copyFileSync(join(root, 'RELEASE-SOURCE-MANIFEST.json'), join(staging, 'RELEASE-SOURCE-MANIFEST.json'))
  copyFileSync(join(root, 'SHA256SUMS.txt'), join(staging, 'SHA256SUMS.txt'))
  const zip = spawnSync('zip', ['-X', '-q', '-r', archive, '.'], { cwd: staging, encoding: 'utf8' })
  if (zip.status !== 0) throw new Error(`zip command failed: ${zip.stderr || zip.stdout || zip.error?.message}`)
} finally {
  rmSync(staging, { recursive: true, force: true })
}
const digest = createHash('sha256').update(readFileSync(archive)).digest('hex')
writeFileSync(`${archive}.sha256`, `${digest}  ${archive.split('/').at(-1)}\n`)
console.log(`RELEASE PACKAGE CREATED: ${archive}`)
console.log(`Source files: ${files.length}`)
console.log(`Archive SHA-256: ${digest}`)
