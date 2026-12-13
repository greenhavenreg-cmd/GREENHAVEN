#!/usr/bin/env node
/** RUN576: fail-fast release/deployment contract for the exact checked-out source. */
import { readFileSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const read = (path) => readFileSync(path, 'utf8')
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const vercel = JSON.parse(read('vercel.json'))
const checks = []
const add = (name, ok, detail = '') => checks.push({ name, ok: Boolean(ok), detail })
const scripts = pkg.scripts ?? {}
const prebuildChecks = scripts['prebuild:checks'] ?? ''
const verifyStatic = scripts['verify:static'] ?? ''
const buildCommand = vercel.buildCommand ?? ''
const installCommand = vercel.installCommand ?? ''
const npmrc = read('.npmrc')
const release = read('lib/app-release.ts')
const appEntry = existsSync('app/page.tsx') || existsSync('app/page.jsx') || existsSync('app/page.js')
  || existsSync('pages/index.tsx') || existsSync('pages/index.jsx') || existsSync('pages/index.js')

add('package.json and both package-lock version fields agree', pkg.version === lock.version && pkg.version === lock.packages?.['']?.version,
  `package=${pkg.version}; lock=${lock.version}; root=${lock.packages?.['']?.version}`)
add('app release identity matches package version', release.includes(`APP_RELEASE_VERSION = "${pkg.version}"`), pkg.version)
add('Node engine and .nvmrc agree on supported Node 24.15.0', pkg.engines?.node === '^24.15.0' && read('.nvmrc').trim() === '24.15.0',
  `engine=${pkg.engines?.node}; .nvmrc=${read('.nvmrc').trim()}`)
add('lockfile is npm lockfile v3', lock.lockfileVersion === 3, `lockfileVersion=${lock.lockfileVersion}`)
add('Next.js application entry exists at repository root', appEntry)
add('Vercel framework is explicitly Next.js', vercel.framework === 'nextjs', vercel.framework ?? 'missing')
add('Vercel install uses clean lockfile installation', /npm ci\s+--legacy-peer-deps/.test(installCommand), installCommand)
add('.npmrc and Vercel install agree on legacy peer dependency policy', /legacy-peer-deps\s*=\s*true/.test(npmrc) && /--legacy-peer-deps/.test(installCommand))
add('Vercel install clears obsolete npm cache-dir aliases', /unset npm_config_cache_dir NPM_CONFIG_CACHE_DIR/.test(installCommand))
add('Vercel build validates the project root before compilation', /check-next-project-root\.mjs/.test(buildCommand) && existsSync('scripts/check-next-project-root.mjs'))
add('Vercel build removes stale Webpack cache safely before compilation', /prepare-vercel-build\.mjs/.test(buildCommand) && existsSync('scripts/prepare-vercel-build.mjs'))
add('Vercel build invokes npm run build so lifecycle prebuild is executed', /npm run build/.test(buildCommand))
add('package vercel-build entrypoint preserves root/cache/build sequence', /check-next-project-root\.mjs/.test(scripts['vercel-build'] ?? '') && /prepare-vercel-build\.mjs/.test(scripts['vercel-build'] ?? '') && /npm run build/.test(scripts['vercel-build'] ?? ''))
add('prebuild lifecycle is wired to the ordered check runner', scripts.prebuild === 'node scripts/run-prebuild-checks.mjs' && existsSync('scripts/run-prebuild-checks.mjs'))
add('RUN562 onboarding production contract is part of prebuild', /check-run562-onboarding-production\.mjs/.test(prebuildChecks))
add('RUN562 device PIN runtime test is part of prebuild', /test-run562-device-pin\.mjs/.test(prebuildChecks))
add('RUN575 search/filter contract remains part of static verification', /check-run575-search-filter-unification\.mjs/.test(verifyStatic))
add('RUN576 deployment contract is registered in prebuild and static verification', /check-run576-deployment-preflight\.mjs/.test(prebuildChecks) && /check-run576-deployment-preflight\.mjs/.test(verifyStatic))
add('RUN562 onboarding gate script and evidence report exist', existsSync('scripts/check-run562-onboarding-production.mjs') && existsSync('docs/RUN562-ONBOARDING-DEVICE-PIN-PRODUCTION-2026-12-02.md'))
add('Vercel upload excludes dependency/build/cache and secret artifacts', /node_modules/.test(read('.vercelignore')) && /\.env/.test(read('.vercelignore')) && /\.next/.test(read('.vercelignore')))

// Execute the exact gate and surface its real summary; do not weaken or rewrite its assertions.
const onboarding = spawnSync(process.execPath, ['scripts/check-run562-onboarding-production.mjs'], { encoding: 'utf8' })
const onboardingOutput = `${onboarding.stdout ?? ''}${onboarding.stderr ?? ''}`
const onboardingPass = onboarding.status === 0 && /RUN562 onboarding production contract: 110\/110 controls passed\./.test(onboardingOutput)
add('RUN562 onboarding contract executes successfully at 110/110', onboardingPass,
  (onboardingOutput.match(/RUN562 onboarding production contract:.*$/m) ?? ['no summary'])[0])

let failed = 0
for (const item of checks) {
  console.log(`${item.ok ? 'PASS' : 'FAIL'} ${item.name}${item.detail ? ` — ${item.detail}` : ''}`)
  if (!item.ok) failed += 1
}
console.log(`RUN576 deployment preflight: ${checks.length - failed}/${checks.length} checks passed.`)
if (failed) process.exit(1)
