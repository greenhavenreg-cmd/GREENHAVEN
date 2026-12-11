#!/usr/bin/env node
/** RUN679: assert patched dependency floors and Pi SDK compatibility boundaries. */
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'))
const failures = []
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`)
  if (!ok) failures.push(name)
}
const version = (value) => String(value || '').replace(/^v/, '').split(/[+-]/)[0].split('.').map((n) => Number(n || 0))
const atLeast = (actual, floor) => {
  const a = version(actual), b = version(floor)
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]
  return true
}
const entries = Object.entries(lock.packages || {})
const packagesNamed = (name) => entries.filter(([path]) => path === `node_modules/${name}` || path.endsWith(`/node_modules/${name}`)).map(([path, data]) => ({ path, version: data.version }))
const allAtLeast = (name, floor) => {
  const found = packagesNamed(name)
  return found.length > 0 && found.every((item) => atLeast(item.version, floor))
}

check('Next.js is on the patched 15.5.29 release', pkg.dependencies?.next === '15.5.29' && allAtLeast('next', '15.5.29'))
check('Next ESLint integration matches the patched framework release', pkg.devDependencies?.['@next/eslint-plugin-next'] === '15.5.29' && pkg.devDependencies?.['eslint-config-next'] === '15.5.29')
check('SimpleWebAuthn server is patched', pkg.dependencies?.['@simplewebauthn/server'] === '13.3.3' && allAtLeast('@simplewebauthn/server', '13.3.3'))
check('Zod uses the patched v4 release', pkg.dependencies?.zod === '4.6.7' && allAtLeast('zod', '4.6.6'))
check('Axios is patched at the root and throughout the legacy Stellar SDK tree', pkg.dependencies?.axios === '1.22.0' && allAtLeast('axios', '1.22.0'))
check('TOML parser is patched throughout the legacy Stellar SDK tree', pkg.overrides?.['stellar-sdk']?.toml === '5.0.1' && allAtLeast('toml', '5.0.1'))
check('Legacy Stellar SDK axios is redirected to the reviewed root Axios version', pkg.overrides?.['stellar-sdk']?.axios === '$axios')
check('DOMPurify is patched', pkg.overrides?.dompurify === '3.5.0' && allAtLeast('dompurify', '3.5.0'))
check('PostCSS override removes vulnerable nested framework copies', pkg.overrides?.postcss === '$postcss' && allAtLeast('postcss', '8.5.23'))
check('Playwright test package is on a patched supported release', atLeast(pkg.devDependencies?.['@playwright/test']?.replace(/^\^/, ''), '1.65.2') && allAtLeast('playwright', '1.65.2'))
check('Pi official backend package remains pinned', pkg.dependencies?.['pi-backend'] === '0.1.3' && lock.packages?.['node_modules/pi-backend']?.version === '0.1.3')
check('Legacy Stellar SDK remains on its official API major', lock.packages?.['node_modules/stellar-sdk']?.version === '10.4.1' && !pkg.overrides?.['stellar-sdk']?.version)
check('Dependency lock root matches package manifest', pkg.version === lock.version && pkg.version === lock.packages?.['']?.version)

if (failures.length) {
  console.error(`\nRUN679 dependency remediation: ${13 - failures.length}/13 passed`)
  process.exit(1)
}
console.log('\nRUN679 dependency remediation: 13/13 passed')
