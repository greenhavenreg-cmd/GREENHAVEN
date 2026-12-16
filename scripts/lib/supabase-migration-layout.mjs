import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const VERSIONED_SQL = /^(\d{14})_[a-z0-9][a-z0-9_-]*\.sql$/i

export function inspectMigrationLayout({ root, policy, mainnetContract }) {
  const errors = []
  const warnings = []
  const testnetDir = join(root, 'supabase', 'migrations')
  const mainnetDir = join(root, 'supabase', 'migrations-mainnet')
  const configPath = join(root, 'supabase', 'config.toml')
  if (!existsSync(configPath)) errors.push('supabase/config.toml is missing; local Supabase CLI configuration is not initialized.')
  if (!existsSync(testnetDir)) errors.push('supabase/migrations is missing.')
  if (!existsSync(mainnetDir)) errors.push('supabase/migrations-mainnet is missing.')

  const inspect = (dir, label) => {
    if (!existsSync(dir)) return []
    const files = readdirSync(dir).filter((name) => name.endsWith('.sql')).sort()
    const versions = new Map()
    for (const file of files) {
      const match = VERSIONED_SQL.exec(file)
      if (!match) {
        errors.push(`${label}: invalid migration filename: ${file}`)
        continue
      }
      const same = versions.get(match[1]) ?? []
      same.push(file)
      versions.set(match[1], same)
      if (statSync(join(dir, file)).size === 0) errors.push(`${label}: empty migration file: ${file}`)
    }
    for (const [version, same] of versions) {
      if (same.length > 1) errors.push(`${label}: duplicate migration version ${version}: ${same.join(', ')}`)
    }
    return files
  }

  const testnetFiles = inspect(testnetDir, 'Testnet')
  const mainnetFiles = inspect(mainnetDir, 'Mainnet')
  const mainnetOnly = new Set(policy.mainnetOnlyFiles ?? [])
  for (const file of testnetFiles) {
    if (mainnetOnly.has(file)) errors.push(`Mainnet-only migration is present in Testnet migration directory: ${file}`)
  }
  for (const file of mainnetOnly) {
    if (!mainnetFiles.includes(file)) errors.push(`Declared Mainnet-only migration is missing from supabase/migrations-mainnet: ${file}`)
  }
  for (const file of mainnetFiles) {
    if (!mainnetOnly.has(file)) errors.push(`Unclassified Mainnet migration is present; classify and review it before use: ${file}`)
  }

  const testnetOnly = new Set(policy.testnetOnlyFiles ?? [])
  for (const file of testnetOnly) {
    if (!testnetFiles.includes(file)) errors.push(`Declared Testnet-only migration is missing from supabase/migrations: ${file}`)
    if (mainnetFiles.includes(file) || mainnetOnly.has(file)) errors.push(`Testnet-only migration crosses into Mainnet source classification: ${file}`)
  }

  for (const env of ['testnet', 'mainnet']) {
    const expected = policy.environments?.[env]?.projectRef
    if (typeof expected !== 'string' || !/^[a-z0-9]{20}$/.test(expected)) errors.push(`Migration policy has no valid ${env} project reference.`)
  }
  if (mainnetContract?.migrationPolicy?.automaticApply !== false) {
    errors.push('Mainnet automatic migration application must remain explicitly disabled.')
  }
  if (mainnetContract?.migrationPolicy?.run684Status !== 'REVIEW_REQUIRED_NOT_APPROVED') {
    errors.push('RUN684 Mainnet migration must remain held for independent review.')
  }

<<<<<<< HEAD
  if (testnetFiles.length !== 286) warnings.push(`Expected 286 Testnet source migrations for this Testnet branch; found ${testnetFiles.length}. Reconcile before release.`)
  if (mainnetFiles.length !== 3) warnings.push(`Expected three isolated Mainnet-only migrations for this Testnet branch; found ${mainnetFiles.length}. Reconcile before release.`)
=======
  if (![276, 277].includes(testnetFiles.length)) warnings.push(`Expected 276 or 277 Testnet source migrations for this Mainnet branch candidate; found ${testnetFiles.length}. Reconcile before release.`)
  if (mainnetFiles.length !== 8) errors.push(`Expected eight isolated Mainnet-only migrations for this audited source; found ${mainnetFiles.length}. Reconcile before release.`)
>>>>>>> 141106ae367eede1215316f0f70be2f9b8d2bcd0

  return {
    ok: errors.length === 0,
    counts: { testnet: testnetFiles.length, mainnet: mainnetFiles.length },
    errors,
    warnings,
  }
}
