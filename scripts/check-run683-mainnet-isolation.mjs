#!/usr/bin/env node
import { readFileSync, readdirSync } from "node:fs"
import { createHash } from "node:crypto"
import { join } from "node:path"

const read = (path) => readFileSync(path, "utf8")
const env = read("config/mainnet.env.example")
const runtime = read("lib/pi-env.ts")
const contract = JSON.parse(read("config/mainnet-release-contract.json"))
const migrationCsv = read("supabase/MAINNET-MIGRATION-REVIEW-RUN684-2026-12-11.csv")
const sourceManifest = read("MIGRATION-SOURCE-MANIFEST.csv")
const migrationPolicy = JSON.parse(read("config/migration-reconciliation-policy.json"))
const checks = []
const check = (label, ok) => {
  checks.push({ label, ok: Boolean(ok) })
  console.log(`${ok ? "PASS" : "FAIL"} ${label}`)
}
const lines = env.split(/\r?\n/)
const has = (line) => lines.includes(line)

check("Dedicated Mainnet deployment profile is explicit", has("GH_DEPLOYMENT_PROFILE=mainnet") && has("NEXT_PUBLIC_GH_DEPLOYMENT_PROFILE=mainnet") && has("NEXT_PUBLIC_GH_PI_NETWORK=mainnet"))
check("Pi Mainnet and production mode are mandatory", has("PI_NETWORK=mainnet") && has("NEXT_PUBLIC_PI_SANDBOX=false") && has("PI_ENV=production") && has("GHC_ENV=production") && has("GHC_PI_ONLY_COMMERCE=1"))
check("Mainnet Pi sandbox resolver rejects Testnet and Preview configuration", /deploymentProfile === "mainnet"/.test(runtime) && /network !== "mainnet"/.test(runtime) && /vercel !== "production"/.test(runtime) && /GH_MAINNET_DEPLOYMENT_PROFILE_MISCONFIGURED/.test(runtime))
check("Mainnet app requires Pi Browser and disables local auth", has("NEXT_PUBLIC_REQUIRE_PI_BROWSER=true") && has("GHC_ALLOW_DEV_AUTH=false") && has("GHC_SERVER_MEMORY=0"))
check("Mainnet environment contains no Testnet unlock or Testnet-only A2U variables", !lines.some((line) => /^(NEXT_PUBLIC_GHC_TESTNET_UNLOCK|GHC_TESTNET_UNLOCK|PI_A2U_TESTNET_ONLY)=/.test(line)))
check("Money movement and non-Pi value rails remain fail-closed", ["PI_A2U_ENABLED=0","PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0","GHC_WITHDRAWALS_ENABLED=false","GHC_BUY_WITH_PI_ENABLED=false","GHC_TIPS_ENABLED=false","GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED=false","PAYSTACK_TRANSFERS_ENABLED=false"].every(has))
check("Mainnet profile never contains a Testnet network or sandbox assignment", !lines.some((line) => /^(PI_NETWORK|NEXT_PUBLIC_GH_PI_NETWORK)=testnet$|^NEXT_PUBLIC_PI_SANDBOX=true$|^GHC_ENV=testnet$/.test(line)))
check("Mainnet contract explicitly separates Portal, Vercel, Supabase and migration histories", contract.profile === "mainnet" && contract.projectSeparation.piDeveloperPortal.includes("separately registered Mainnet app") && contract.projectSeparation.vercel.includes("Dedicated Mainnet project") && contract.projectSeparation.supabase.includes("Dedicated Mainnet Supabase project") && contract.projectSeparation.testnet.includes("Separate"))
check("Mainnet migration execution is never automatic", contract.migrationPolicy.automaticApply === false && contract.mainnetRestrictions.automaticMigrationApplication === false)
check("Pi-only Mainnet transaction policy is explicit", contract.mainnetRestrictions.piOnlyTransactions === true && contract.mainnetRestrictions.ghcSpendAndTransfers === false)
const rows = migrationCsv.trim().split(/\r?\n/).slice(1).map((line) => line.split(","))
const excluded = rows.filter((row) => row[2] === "EXCLUDE_FROM_MAINNET_CANDIDATE")
check("Known Testnet-only migrations remain excluded from Mainnet candidate set", excluded.length >= 9 && excluded.every((row) => row[2] !== "MAINNET_REVIEW_REQUIRED_NOT_APPROVED"))
const profileMigrationName = "20261214150000_profile_visibility_and_follow_integrity.sql"
const profileMigrationPath = "supabase/migrations/" + profileMigrationName
const profileMigrationBytes = readFileSync(profileMigrationPath)
const profileMigrationManifestRow = sourceManifest.trim().split(/\r?\n/).slice(1).find((line) => line.startsWith(`${profileMigrationName},`))
check("Testnet profile visibility migration has the verified source size and SHA-256", profileMigrationBytes.length === 8867 && createHash("sha256").update(profileMigrationBytes).digest("hex") === "ccdde475abc986e8ed24558af622cbebe710efddd21b1a359f309350153280e6" && profileMigrationManifestRow === `${profileMigrationName},REQUIRED,8867`)
check("Testnet profile visibility migration is policy-classified Testnet-only and absent from Mainnet overlay", migrationPolicy.testnetOnlyFiles.includes(profileMigrationName) && !rows.some((row) => row[0] === profileMigrationName))
check("No migration is silently promoted from review to auto-apply", rows.every((row) => row[2] !== "AUTO_APPLY" && row[2] !== "APPLY_ON_DEPLOY"))
check("Mainnet database boundary documents separate storage, backups and migration history", /Mainnet has its own Supabase project/i.test(read("supabase/mainnet/README.md")) && /Never replay an applied migration/i.test(read("supabase/mainnet/README.md")))
const shellCss = read("app/gh-experience-atlas-run681.css")
check("Shared mobile navigation uses larger touch targets and clear active state", /min-height:\s*3\.7rem/.test(shellCss) && /aria-current="page"/.test(shellCss) && /safe-area-inset-bottom/.test(shellCss))
check("Navigation refinement supports wide layouts and reduced motion", /@media \(min-width: 720px\)/.test(shellCss) && /prefers-reduced-motion: reduce/.test(shellCss))
check("RUN683 release record captures the supplied preview review and release boundaries", /110-second Pi Browser preview recording/.test(read("docs/releases/RUN683-MAINNET-ISOLATION-AND-MOBILE-SHELL-2026-12-11.md")) && /Not performed:/.test(read("docs/releases/RUN683-MAINNET-ISOLATION-AND-MOBILE-SHELL-2026-12-11.md")))
const failed = checks.filter((item) => !item.ok)
console.log(`RUN683 Mainnet isolation contract: ${checks.length - failed.length}/${checks.length} passed`)
if (failed.length) process.exit(1)
