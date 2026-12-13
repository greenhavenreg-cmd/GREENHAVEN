# RUN713 — Source reconciliation and global-testing validation report

Date: 2026-12-13  
Product version: `0.338.282`  
Base GitHub `testnet` commit: `c9405c5f29773c8a78a0e8c10664e8df31cfabd8`  
Source baseline snapshot: `GREENHAVEN-testnet.zip`  
Candidate input: RUN710 revised archive plus RUN712 experience-quality repair

## Reconciliation result

- Baseline snapshot: 3,707 files.
- RUN712 candidate input: 3,721 files.
- Candidate had 22 existing files with content differences and 14 added paths relative to the snapshot; no baseline paths were missing.
- Reconciled local candidate retains all candidate-only features and docs, keeps the membership-statistics migration source paired with its manifest/reconciliation records, and does not delete or rewrite the recovered baseline wholesale.
- Fixed stale RUN684 source-inventory assertion after the Testnet inventory increased to 279 files plus one isolated Mainnet-only SQL file (280 combined). The Mainnet overlay now explicitly counts the new Testnet-only membership-statistics migration as excluded from the Mainnet candidate.
- Fixed a 32px dismiss control in the new network-growth card to use a 44px target.
- Registered the three active source-reconciliation/RUN701/RUN703 documents in the documentation-hygiene contract.
- Refreshed the source manifest and SHA256SUMS for the exact local candidate tree. These are integrity inventories only, not release approval.

## Verification performed

- RUN663 experience-quality contract: 19/19 PASS.
- RUN701 membership statistics contract: 10/10 PASS.
- Migration source manifest: 280/280 PASS.
- RUN696 Plans 1–4 evidence contract: 17/17 PASS before package-hash regeneration; final hash verification is included in the regenerated integrity manifest.
- RUN700 Plans 1–4 source reconciliation: 22/22 PASS.
- Supabase migration layout: 279 Testnet + 1 isolated Mainnet SQL file; regression 5/5 PASS.
- RUN684 Mainnet boundary contract: 28/28 PASS after count reconciliation.
- RUN468 touch-target expansion contract: PASS after the growth-card fix.
- Documentation hygiene: PASS after registering the current docs.
- `npm run verify:static`: not complete; it reached `scripts/check-frontend-button-semantics.mjs` and stopped because package `typescript` is absent. No `node_modules` directory is available and dependency installation cannot be completed in this environment.
- `node scripts/run-prebuild-checks.mjs`: blocked immediately because local Node is `22.16.0`, below required `^24.15.0`.
- Full Playwright, typecheck, lint, Next.js production build, authenticated Pi Browser flow, and disposable PostgreSQL 17 migration rehearsal remain unverified.

## Safety boundary

No GitHub branch ref, commit, push, PR, Vercel deployment, Vercel environment variable, Supabase migration, migration history, or Mainnet setting was changed. Testnet financial operations and Mainnet promotion remain subject to existing fail-closed gates. This archive is a reconciled local candidate, not a released build and not proof that the remote GitHub branch has been updated.
