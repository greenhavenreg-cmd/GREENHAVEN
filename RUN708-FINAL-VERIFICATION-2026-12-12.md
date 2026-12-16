# RUN708 — Final local verification and synchronization boundary

Date: 2026-12-12
Project version: `0.338.282`
Source: uploaded RUN707 archive; no package version or dependency manifest changes made.

## GitHub baseline checked

- Repository: `greenhavenreg-cmd/GREENHAVEN`
- Branch: `testnet`
- Current observed branch head: `72ad3595dac99e036d519ab8a5a0ab49ceec766f`
- The branch remains unchanged by this run.
- The local archive is not a Git working clone and is not a byte-for-byte checkout of the latest remote tree. Do not force-push it or replace the branch wholesale. The remote branch has files whose content differs from the archive, so a selective three-way synchronization is required before committing.

## Re-run results on the uploaded source

- RUN700 Plans 1–4 source reconciliation: 22/22 passed.
- RUN700 migration reconciler regression: 16/16 passed.
- RUN701 membership statistics: 10/10 passed.
- Supabase migration layout: 279 Testnet SQL files, 1 isolated Mainnet SQL file; structural check passed.
- Supabase migration layout regression: 5/5 passed.
- Project truth: 11/11 passed.
- ZIP archive integrity: passed (`unzip -t` equivalent; no corrupt entries).

## Dependency / full-build limitation

- `.nvmrc` pins Node `24.15.0`; this runner only has Node `22.16.0`.
- `npm ci --ignore-scripts --no-audit --no-fund --offline` failed because the local npm cache lacks `zod@4.6.7`; the environment has no usable cached dependency set.
- Full TypeScript, lint, prebuild/static suite and production build therefore remain unverified. Do not bypass the runtime guard or call this release-ready.

## Safety / live-state boundary

- No GitHub commit/ref update or push was performed.
- No Vercel deployment/environment change was performed.
- No Supabase migration or financial mutation was performed.
- The live migration history remains 271 rows with 270 unique source mappings and one duplicate RUN406 row unresolved. Nine source files remain without unique Testnet mappings; they are not an apply list.
- Payout statuses require provider-receipt reconciliation; `paid` labels alone are insufficient.
- Pi ad verification remains incomplete and must not issue rewarded credits.

## Next required engineering actions

1. Use a real checkout at the exact `testnet` head and selectively apply the verified source deltas from this archive; preserve all unrelated remote changes.
2. Install the lockfile under Node 24.15.0 and run the complete CI/static, TypeScript, lint and production build suites.
3. Resolve migration aliases with SQL-effect/checksum evidence and provenance review; no automatic replay.
4. Configure required Testnet secrets only through secure Vercel settings, then run provider-backed Testnet acceptance tests with dedicated accounts.
5. Keep Mainnet approval and Pi ads blocked until their separate gates pass.
