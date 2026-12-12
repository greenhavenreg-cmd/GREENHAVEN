const stem = (file) => String(file).replace(/\.sql$/i, '')

export function reconcileMigrationHistory({ environment, projectRef, expectedProjectRef, sourceFiles, rows, aliases = [], mainnetOnlyFiles = [] }) {
  const errors = []
  if (!['testnet', 'mainnet'].includes(environment)) errors.push('environment must be testnet or mainnet')
  if (projectRef !== expectedProjectRef) errors.push('snapshot projectRef does not match the configured environment project')
  if (!Array.isArray(sourceFiles) || !Array.isArray(rows)) errors.push('sourceFiles and rows must be arrays')
  const mainnetOnly = new Set((Array.isArray(mainnetOnlyFiles) ? mainnetOnlyFiles : []).map(stem))
  const sources = Array.isArray(sourceFiles) ? sourceFiles.map(stem) : []
  const candidateSources = sources.filter((source) => environment !== 'testnet' || !mainnetOnly.has(source))
  const duplicateSources = sources.filter((name, index) => sources.indexOf(name) !== index)
  if (duplicateSources.length) errors.push(`duplicate source migration names: ${[...new Set(duplicateSources)].join(', ')}`)
  const versions = (Array.isArray(rows) ? rows : []).map((row) => row?.version).filter(Boolean)
  const duplicateVersions = versions.filter((version, index) => versions.indexOf(version) !== index)
  if (duplicateVersions.length) errors.push(`duplicate remote migration versions: ${[...new Set(duplicateVersions)].join(', ')}`)

  const mapped = []
  const knownRemoteOnly = []
  const unresolvedRemote = []
  const usedSources = new Set()
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row.version !== 'string' || typeof row.name !== 'string' || !row.version.trim() || !row.name.trim()) {
      unresolvedRemote.push({ row, reason: 'remote row must contain non-empty string version and name' })
      continue
    }
    const alias = aliases.find((item) => item.environment === environment && item.version === row.version && item.name === row.name)
    if (alias) {
      if (!alias.sourceFile) {
        knownRemoteOnly.push({ version: row.version, name: row.name, disposition: alias.disposition, reason: alias.reason })
        unresolvedRemote.push({ version: row.version, name: row.name, reason: alias.disposition || 'known remote record has no source file' })
        continue
      }
      const target = stem(alias.sourceFile)
      if (!sources.includes(target)) {
        unresolvedRemote.push({ version: row.version, name: row.name, reason: `explicit alias points to missing source file ${alias.sourceFile}` })
        continue
      }
      if (usedSources.has(target)) {
        unresolvedRemote.push({ version: row.version, name: row.name, reason: `source file ${alias.sourceFile} is mapped more than once` })
        continue
      }
      usedSources.add(target)
      mapped.push({ version: row.version, name: row.name, sourceFile: `${target}.sql`, match: 'explicit-alias' })
      continue
    }
    const candidates = sources.filter((source) => source === row.name || source === `${row.version}_${row.name}` || (source.startsWith(`${row.version}_`) && source.slice(row.version.length + 1) === row.name))
    if (candidates.length === 1 && !usedSources.has(candidates[0])) {
      usedSources.add(candidates[0])
      mapped.push({ version: row.version, name: row.name, sourceFile: `${candidates[0]}.sql`, match: 'exact-name-or-version-prefix' })
    } else {
      unresolvedRemote.push({ version: row.version, name: row.name, reason: candidates.length > 1 ? 'ambiguous source mapping' : candidates.length === 1 ? 'source file is already mapped to another remote record' : 'no exact source filename/alias match; semantic equivalence must be reviewed manually' })
    }
  }
  // Keep Mainnet-only SQL visible for forbidden-history detection, but never show it
  // as an unapplied Testnet candidate.
  const pendingSource = candidateSources.filter((source) => !usedSources.has(source)).map((source) => `${source}.sql`)
  const forbiddenTestnet = environment === 'testnet' ? mapped.filter((item) => mainnetOnly.has(stem(item.sourceFile))) : []
  if (forbiddenTestnet.length) errors.push(`Mainnet-only migrations are present in Testnet history: ${forbiddenTestnet.map((item) => item.sourceFile).join(', ')}`)
  if (unresolvedRemote.length) errors.push(`${unresolvedRemote.length} remote history record(s) do not have a verified source mapping`)
  return {
    environment,
    projectRef,
    sourceCount: candidateSources.length,
    remoteCount: Array.isArray(rows) ? rows.length : 0,
    mappedCount: mapped.length,
    pendingSourceCount: pendingSource.length,
    pendingSource,
    mapped,
    knownRemoteOnly,
    unresolvedRemote,
    duplicateVersions: [...new Set(duplicateVersions)],
    duplicateSources: [...new Set(duplicateSources)],
    forbiddenTestnet,
    readyForReview: errors.length === 0,
    errors,
  }
}
