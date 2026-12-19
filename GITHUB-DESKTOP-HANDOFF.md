# GreenHaven — Mainnet branch handoff

**Candidate:** 0.338.285 / RUN754 cross-service actionable notifications  
**Target Git branch:** `main`  
**Vercel intent:** Production / Mainnet only  
**Supabase intent:** Existing Mainnet project only  
**Release status:** Source-repair candidate; **Mainnet promotion is NOT APPROVED**

## What is prepared
- Full project source from the supplied RUN754 archive.
- Root `vercel.json` is the Mainnet configuration; it does not run the Testnet-only preflight.
- Mainnet-only migration candidates remain isolated under `supabase/migrations-mainnet/`.
- Mainnet environment template is `config/mainnet.env.example`; root `.env.example` intentionally remains Testnet-fenced.
- Financial execution remains fail-closed. No migration is automatically applied by this package.

## GitHub Desktop handoff
1. Back up your current local repository folder.
2. Do not proceed until Testnet acceptance and Mainnet release approval are recorded.
3. In GitHub Desktop, fetch origin and check out `main`.
4. Extract this ZIP into the checked-out repository folder, replacing tracked project files. **Keep the existing `.git` directory** and private local environment files.
5. Confirm the root `vercel.json` is this package's Mainnet config (without Testnet preflight).
6. Do not stage `.env.local`, `.vercel`, `node_modules`, `.next`, service-role keys, Pi API keys, or other secrets.
7. Run the release checks below on Node.js 24.15.0 or the exact CI-pinned runtime.
8. Review the entire changed-file list, especially `supabase/`, `config/`, `package.json`, lockfile, and payout/auth routes. Commit and push normally; never force-push.

## Required checks before push
- `node scripts/check-no-merge-conflict-markers.mjs`
- `node scripts/test-no-merge-conflict-markers.mjs`
- `node scripts/check-run754-cross-service-notification-coverage.mjs`
- `node --disable-warning=ExperimentalWarning --experimental-strip-types scripts/test-run754-notification-buckets.mjs`
- `node scripts/check-run671-mainnet-profile.mjs`
- `node scripts/check-run683-mainnet-isolation.mjs`
- `node scripts/check-run682-pi-mainnet-compliance.mjs`
- `npm ci --legacy-peer-deps`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

The supplied container runtime was Node 22.16.0, not the pinned Node 24.15.0. The RUN754 static coverage check passed 23/23, the Mainnet profile/isolation checks passed 17/17, the RUN684 boundary check passed 28/28, the migration layout check passed, and the Mainnet migration release gate correctly remains held. The TypeScript runtime regression did not execute successfully under Node 22.16.0. Do not treat this package as production-certified.

## Supabase and production safety
Do not apply, repair, reset, or push migrations. The source inventory contains 288 Testnet migrations and 11 isolated Mainnet-only candidate migrations; the Mainnet live migration-history reconciliation still has unmatched records, and RUN684 remains held. Keep all Mainnet money movement fail-closed. A successful GitHub push or Vercel build is not approval to enable payments, withdrawals, or migrations.
