# RUN750 — Mainnet withdrawal control and release-gate hardening

Date: 2026-12-18  
Baseline: `GREENHAVEN-FULL-BRANCH-RECONCILIATION-2026-12-18-RUN749-MAINNET-WITHDRAWALS-DISABLED.zip`  
Scope: Mainnet-only financial withdrawal denial, PIN lifecycle isolation, and CI/prebuild enforcement.

## Changes

1. Mainnet withdrawal PIN status reads return a disabled response before PIN storage access.
2. Mainnet withdrawal PIN creation, verification and change requests are rejected before rate-limit or PIN-store operations.
3. Mainnet PIN-recovery status, setup and reset paths are disabled before recovery storage/RPC access.
4. The RUN749 Mainnet withdrawal checker now covers these PIN and recovery routes (16 assertions total).
5. The RUN749 checker and its wiring regression test are included in `prebuild:checks`, `verify:static`, and `audit:mainnet-release`.
6. Documentation hygiene now explicitly classifies the 18 December branch reconciliation and RUN749/RUN750 release records rather than weakening the documentation gate.

## Verification

- `node scripts/check-run749-mainnet-withdrawals-disabled.mjs` — 16/16 passed.
- `node scripts/test-run749-mainnet-withdrawals-disabled.mjs` — passed; confirms the checker runs in all three release paths and all six Mainnet withdrawal/A2U switches remain false.
- `node scripts/check-doc-hygiene.mjs` — passed after explicitly classifying the current release records.
- `node scripts/check-project-truth.mjs` — 11/11 passed.
- `node scripts/check-migration-source-manifest.mjs` — 299/299 passed.
- `node scripts/check-run684-mainnet-boundary.mjs` — 28/28 passed.
- `node scripts/check-run683-mainnet-isolation.mjs` — 17/17 passed.
- `node scripts/check-run694-mainnet-payout-isolation.mjs` — 16/16 passed.
- `node scripts/check-run725-dual-environment-integrity.mjs` — 16/16 passed.
- `node scripts/check-supabase-migration-layout.mjs` and `node scripts/test-supabase-migration-layout.mjs` — passed (5/5 regression assertions).
- `node scripts/run-prebuild-checks.mjs --list` — 670 checks discovered; RUN749 checker, regression test and documentation archive index check are included.
- `node scripts/check-documentation-archive-index.mjs` — 4/4 passed; 55 historical records and 68 release records indexed with no omissions.
- Vercel Testnet Preview for the final PR #27 head — **READY**; all 673/673 prebuild checks passed, Next.js production compilation passed (55s), static page generation passed (28/28), and deployment completed. No warning/error messages were found in the final 100 build events; the only stderr event was Vercel’s normal “Build Completed” line.
- Full `npm run verify:static` reached `scripts/check-frontend-button-semantics.mjs` and stopped because the local workspace has no installed `typescript` package. No complete-suite pass is claimed.

## Release limitations

The runtime available for this local pass is Node `22.16.0`; the project requires Node `^24.15.0`. Dependencies are not installed in the workspace. Full typecheck, lint, production build, exact Node 24.15.0 prebuild, Testnet acceptance and Pi Browser/device acceptance remain outstanding. The Mainnet migration history still has 127 unmatched rows in the dated source snapshot, so migration release remains held. No migrations were applied. Draft PR #27 was opened from `run750-mainnet-withdrawal-lockdown-20261218` and is not merged. The Testnet project preview is READY at https://greenhaven-testnet-myuq4k1mk-greenhavenreg-5659.vercel.app; no Mainnet Production deployment was created or promoted.

**Decision:** Mainnet withdrawal controls remain fail-closed. Source-level hardening is verified by focused checks; production release remains blocked pending complete supported-runtime validation and migration reconciliation.

## GitHub review

Draft PR: https://github.com/greenhavenreg-cmd/GREENHAVEN/pull/27. The branch source parity inspection passed 17/17 assertions. Production promotion remains blocked pending CI and supported-runtime acceptance.
