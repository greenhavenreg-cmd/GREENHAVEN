#!/usr/bin/env node
/** RUN679: declare reviewed dependency targets and supply-chain overrides. */
import { readFileSync, writeFileSync } from 'node:fs'

const packagePath = 'package.json'
const pkg = JSON.parse(readFileSync(packagePath, 'utf8'))

Object.assign(pkg.dependencies, {
  axios: '1.22.0',
  '@simplewebauthn/browser': '13.3.3',
  '@simplewebauthn/server': '13.3.3',
  next: '15.5.29',
  zod: '4.6.7',
})
Object.assign(pkg.devDependencies, {
  '@next/eslint-plugin-next': '15.5.29',
  '@playwright/test': '^1.65.2',
  'eslint-config-next': '15.5.29',
})

pkg.overrides = {
  ...(pkg.overrides || {}),
  dompurify: '3.5.0',
  postcss: '$postcss',
  'stellar-sdk': {
    ...((pkg.overrides || {})['stellar-sdk'] || {}),
    axios: '$axios',
    toml: '5.0.1',
  },
}

pkg.scripts['check:run679-dependency-remediation'] = 'node scripts/check-run679-dependency-remediation.mjs'
for (const scriptName of ['verify:static', 'prebuild:checks']) {
  const script = pkg.scripts[scriptName] || ''
  if (!script.includes('check-run679-dependency-remediation.mjs')) {
    pkg.scripts[scriptName] = script
      ? `${script} && node scripts/check-run679-dependency-remediation.mjs`
      : 'node scripts/check-run679-dependency-remediation.mjs'
  }
}

writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`)
console.log('RUN679 dependency targets and safe transitive overrides written to package.json.')
