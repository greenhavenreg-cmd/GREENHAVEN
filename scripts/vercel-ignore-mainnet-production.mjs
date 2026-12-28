import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const branch = (process.env.VERCEL_GIT_COMMIT_REF ?? '').trim()
if (!branch) {
  console.log('Skipping deployment: Vercel Git branch metadata is missing; fail-closed.')
  process.exit(0)
}
if (branch !== 'main') {
  console.log(`Build allowed for non-Mainnet branch: ${branch || 'unknown'}`)
  process.exit(1)
}

const contractPath = resolve(process.cwd(), 'config/mainnet-release-contract.json')
const contract = JSON.parse(readFileSync(contractPath, 'utf8'))
if (contract.productionDeployments !== true) {
  console.log('Skipping Mainnet production build: release contract is not explicitly approved.')
  process.exit(0)
}

console.log('Mainnet production build explicitly enabled by the release contract.')
process.exit(1)
