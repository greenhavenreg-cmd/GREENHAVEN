# Mainnet archive verification — 2026-12-10

Package: `0.338.269` / RUN673  
Deployment lane: GitHub `main` → Vercel `greenhaven` Production → Mainnet Supabase

## Packaging and source integrity

- Original uploaded ZIP passed its CRC/integrity test.
- No duplicate archive paths, absolute paths, path-traversal entries or symlinks were found.
- Package and lockfile versions both match `0.338.269`; lockfile version is 3.
- Required Node runtime is `^24.15.0`; `.nvmrc` pins `24.15.0`.
- Canonical source SQL migration files: 274.
- No `.env`/`.env.local`/credential files, `.git`, `node_modules`, `.next`, coverage or local build artifacts were included.
- Repository secret-pattern scan: PASS (zero potential secret values).
- Vercel build-upload hygiene: 17/17 PASS.
- Documentation hygiene: PASS.
- RUN673 test deployment-marker isolation: PASS.
- RUN449 root environment template restoration: 6/6 PASS.
- RUN657 payout execution defaults: 7/7 PASS.
- RUN512 Testnet profile parity: 45/45 PASS.
- RUN671 Mainnet profile guard: 11/11 PASS, including the current verified Production domain.

## Live target identity (read-only)

See `docs/DEPLOYMENT-TARGET-MATRIX-2026-12-10.md`. Vercel and Supabase project identities were read from the connected accounts. No project settings, credentials, deployments or databases were changed.

## Not certified

The available runtime is Node `22.16.0`, while this project requires Node `24.15.x`. The runtime guard correctly fails on the available Node version. Therefore full prebuild, full dependency installation, complete static suite, TypeScript typecheck, ESLint, fresh `npm audit`, Next.js production build, browser/device/Pi Browser acceptance and outstanding database acceptance are **not certified**.

## Safety status

This archive is a corrected source candidate, not a deployment approval. No GitHub push, Vercel deployment, Supabase migration, Pi payment, wallet transfer, payout, withdrawal, settlement or environment-secret mutation was performed. Testnet payout request intake, payout execution and auto-execution remain disabled. Mainnet money-moving paths remain fail-closed and Mainnet remains on HOLD.
