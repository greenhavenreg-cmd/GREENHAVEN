# GreenHaven — Complete branch and deployment reconciliation

**Audit date:** 18 December 2026  
**Repository:** `greenhavenreg-cmd/GREENHAVEN`  
**Canonical environments:** `testnet` (Testnet Preview source) and `main` (Mainnet Production source)  
**Prepared source candidate:** `0.338.285` — Testnet RUN744 / Mainnet RUN743 migration source reconciliation  
**Disposition:** source repair prepared locally; no remote branch, deployment, Vercel setting, or Supabase database was changed.

## Executive result

The repository currently exposes 28 branches: two environment branches and 26 topic/export/recovery branches. `main` and `testnet` have substantially diverged: GitHub comparison reports **570 commits ahead on `testnet` and 358 commits ahead on `main`** (928 branch-unique commits across the two histories). This is not safe to reconcile with a blind merge or by merging every topic branch into both environments.

The local dual-environment candidate is the safest common source baseline currently available. It contains a clean application tree, 288 Testnet migrations, 11 isolated Mainnet-only migrations, and an exact 287-row Mainnet review projection from the 299-row combined source manifest. It preserves the separate Testnet and Mainnet release profiles and their database histories.

The audit found and repaired two source-verification defects in this local candidate:

1. RUN700 still asserted the previous 291-source / 286-row Mainnet overlay inventory. The current candidate has 299 source rows, 12 Testnet-only files, and 287 Mainnet-eligible rows. The check now derives the exact environment projection, rejects duplicates, and verifies that no Testnet-only migration enters the Mainnet review overlay.
2. The repository import resolver scanned historical `.reconciliation/variants` snapshots as if they were active application source, producing 132 false unresolved-import reports. The resolver now excludes this archive-only directory; the active source scan resolves 2,316 files with zero unresolved imports.
3. RUN696 incorrectly required the historical Plan 4 release manifest and `SHA256SUMS.txt` to have equal line counts. The checksum file also carries audit/reconciliation artifacts, so the gate now validates unique, well-formed paths and coverage of every Plan 4 manifest path while deferring final byte/hash binding to Plan 6. The current historical manifest has 3,756 entries and the checksum inventory has 4,013 entries; 102 stored hashes differ, so these are not final exact-archive checksum proof.

A new merge-conflict guard and regression test have also been added to the static/prebuild gates and GitHub CI workflows. This directly addresses the failure mode that currently blocks `main`.

## Canonical branch state

| Branch | Head | Latest observed CI | Assessment |
|---|---|---|---|
| `testnet` | `bd6512cdb7bc9826ac2c79d96fd1be94117acc3a` | CI run 933 passed; dependency audit run 936 passed; Testnet migration preflight run 102 passed | Canonical Testnet branch, but current head has not yet been shown as a Vercel Preview deployment. |
| `main` | `9d4b5709014f0cfaeeed163f5e2bdd244d60b37d` | CI run 939 failed; dependency audit run 942 failed | Mainnet branch is blocked by an unresolved merge commit; do not promote. |

### Main branch deployment blocker

The latest `main` commit `9d4b570` (`ufuyfuig`) is a merge commit with parents `3d5e521` and `141106a`. Its tree contains unresolved Git conflict markers in **27 active source/configuration files**, including `package.json`, Mainnet release contracts, migration inventories/policies, migration checks, and the premium-membership screen. Several affected JSON/CSV/Markdown artifacts are consequently invalid or internally contradictory.

GitHub Actions confirms the first hard failure: `scripts/check-dependency-lock-integrity.mjs` cannot parse `package.json` because a conflict marker appears at line 21. Both CI and the dependency-security audit stop before installation; the typecheck/lint/build job is skipped. The `package-lock.json` itself is clean and has the same blob on `main` and `testnet`; regenerating it would not fix the root cause.

The local candidate has zero active merge-conflict markers and all active JSON configuration files parse. The new guard reports all unresolved markers with file and line before dependency-lock parsing or build steps begin.

## Vercel reconciliation

Three Vercel projects are currently linked to the same GitHub repository:

- `greenhaven` — latest deployment from `main` commit `9d4b570`: **ERROR**, Production target.
- `greenhaven-testnet` — latest deployment from `main` commit `9d4b570`: **ERROR**, Production target. Its latest successful Testnet Preview observed in the deployment list is commit `0f1e1b7`, not the current `testnet` head `bd6512c`.
- `greenhaven-rfim` — latest deployment from `main` commit `9d4b570`: **ERROR**, Production target. Its continuing purpose and whether it is still required should be confirmed before any project consolidation.

The `greenhaven` project has Production domains attached and password protection is disabled; SSO protection applies to Preview deployments only. `greenhaven-testnet` currently has no Vercel SSO/password protection. Application-level Pi authentication remains a separate mandatory control and must not be replaced by Vercel protection.

**Outstanding Vercel work:** verify each project's Git production branch, ignored-build command, environment variables, domain assignment, and deployment protection. The Testnet project must build only the intended Testnet branch/profile and must not publish a Mainnet Production target. Do not change project settings until the correct purpose and environment ownership of all three projects are confirmed.

The canonical root `vercel.json` in this archive is Testnet-specific. Use `DEPLOYMENT-REPAIR/testnet-vercel.json` for Testnet and `DEPLOYMENT-REPAIR/mainnet-vercel.json` as the root `vercel.json` on Mainnet. The Mainnet overlay retains the security headers and cron configuration while removing the Testnet-only preflight command.

## Topic branch disposition

Branch comparisons below use the environment branch named by the topic branch. “Ahead/behind” is relative to that branch's canonical base; it is not a recommendation to merge the histories wholesale.

### Already absorbed, superseded, or redundant

| Topic branch | Comparison | Disposition |
|---|---:|---|
| `feat/shared-presence-activity-mainnet-20261216` | 0 ahead / 24 behind `main` | No unique commit remains; already absorbed/superseded. |
| `feat/shared-presence-activity-testnet-20261216` | 0 ahead / 21 behind `testnet` | No unique commit remains; already absorbed/superseded. |
| `run733-community-repair-mainnet-20261214` | 0 ahead / 183 behind `main` | No unique commit remains; already absorbed/superseded. |
| `run733-community-repair-testnet-20261214` | 0 ahead / 185 behind `testnet` | No unique commit remains; already absorbed/superseded. |
| `unused-prod` | 0 ahead / 358 behind `main` | Obsolete branch with no unique commits; archive/delete only after owner confirmation. |
| `fix/testnet-community-report-shortcut-20261216` | 6 ahead / 40 behind `testnet` | Duplicate of the corresponding verification branch. The current Testnet `premium-community-hub.tsx` and RUN746 check already match this branch's relevant content. |
| `verify/testnet-community-report-shortcut-20261216` | 6 ahead / 40 behind `testnet` | Duplicate of the fix branch above; no separate merge required. |
| `fix/testnet-pi-only-marketplace-ui-20261216` | 12 ahead / 39 behind `testnet` | Do not merge wholesale. Its RUN747/RUN748 checks match current Testnet, while its marketplace screen is older and lacks the current seller presence/timestamp metadata. |
| `audit/mainnet-engagement-truthfulness` | 2 ahead / 159 behind `main` | The changed Pioneer activity source already has the same blob on `main` and `testnet`; no source transplant needed. |
| `fix/mainnet-auth-completion-2026-12-11` | 22 ahead / 332 behind `main` | Its public-route policy matches current `main`; the Mainnet auth-control-plane source migrations are already represented in the consolidated candidate and must not be replayed. |
| `fix/main-withdrawal-gate-regression-2026-12-12` | 2 ahead / 324 behind `main` | Its older checker is weaker than the current `main` checker, which also verifies early gate ordering and executor readiness. Do not port the older checker. |

### Divergent branches retained for selective review — not bulk merges

| Topic branch | Comparison | Review focus |
|---|---:|---|
| `chore/mainnet-security-remediation-2026-12-10` | 14 ahead / 347 behind `main` | Dependency/security documentation and lockfile-era changes. Current Testnet CI/security audit is green; review only if a specific remediation is absent from the candidate. |
| `fix/mainnet-community-report-shortcut-20261216` | 21 ahead / 42 behind `main` | Community reporting shortcut and Pi-only commerce UX. The consolidated candidate already contains RUN746–RUN748 checks; all three focused checks pass. |
| `fix/run679-mainnet-compliance-readiness-20261211` | 30 ahead / 330 behind `main` | Mainnet compliance and migration-history records. Preserve its audit evidence, but do not merge its older tree or alter the current 127-row hold. |
| `fix/run682-vercel-secret-scan-mainnet-docs-20261211` | 13 ahead / 329 behind `main` | Secret-scan remediation and Pi compliance documentation. Review the specific documentation/security fixes against the current candidate before archiving the branch. |
| `profile-public-access-mainnet-2026-12-14` | 30 ahead / 308 behind `main` | Includes profile visibility work and a Testnet-only migration. The migration must remain classified Testnet-only and excluded from Mainnet. |
| `profile-public-access-repair-2026-12-14` | 59 ahead / 322 behind `main` | Larger older profile repair branch; preserve only changes not already represented in current profile APIs and tests. Do not promote its Testnet-only SQL to Mainnet. |
| `reconcile/mainnet-release-gate-20261216` | 1 ahead / 43 behind `main` | One package/prebuild gate update. The current candidate now registers the Mainnet gate and RUN700 passes after the inventory assertion repair. |
| `run-mainnet-audit-20261214` | 3 ahead / 290 behind `main` | Mainnet/Testnet gap audit and migration-plan evidence; retain as review material, not as a source merge. |
| `verify/mainnet-community-report-shortcut-20261216` | 6 ahead / 42 behind `main` | Older verification branch; review against the RUN746–RUN748 checks already present in the candidate. |
| `recovery/testnet-session-test-isolation-20261210` | 5 ahead / 440 behind `testnet` | Its session test is older than current Testnet: current tests clear additional database environment markers and retain the production durability rejection. Do not replace the current test with the older branch version. |
| `run691-user-messaging-delivery-20261214` | 76 ahead / 570 behind `testnet` | Large older source snapshot. Current candidate contains the RUN691 messaging delivery contract; do not merge this divergent tree wholesale. |
| `feat/run680-storage-media-experience-20261211` | 49 ahead / 570 behind `testnet` | Large older storage/media source snapshot; selective audit only. |
| `feat/run681-atlas-product-experience-20261211` | 49 ahead / 570 behind `testnet` | Large older Atlas experience source snapshot; selective audit only. |
| `fix/run440-vercel-prebuild-isolation-20261211` | 49 ahead / 570 behind `testnet` | Older prebuild/session branch; current source has newer release checks and runtime boundaries. Do not merge wholesale. |
| `export/greenhaven-full-source-20261216` | 1 ahead / 0 behind `testnet` | Adds only a temporary source-export workflow. It is not product code; remove/archive after export completion and owner confirmation. |

No topic branch was deleted, merged, force-updated, or rewritten during this audit. Open pull requests remain review artifacts; close them only after confirming that their unique changes are represented in the canonical candidate and the PR's acceptance requirements are met.

### Open pull requests observed

Ten pull requests were open at audit time and were not auto-merged or closed: **#13** RUN691 cross-device messaging; **#12** Mainnet live-schema/migration reconciliation; **#11** cross-user profiles/follow/likes/direct messaging; **#10** public profile experience; **#9** Mainnet withdrawal gate regression; **#8** Mainnet secret-scan and Pi compliance audit; **#7** RUN679 Mainnet Pi-only compliance; **#6** RUN678/RUN679 Vercel prebuild and dependency remediation; **#5** Mainnet authentication wiring/schema; and **#1** RUN673 test deployment-marker isolation. Several are drafts. Their source changes must be compared with the canonical candidate before merging; the PR description alone is not proof that the work is still missing.

## Local source repairs and verification

### Changes prepared in this archive

- Updated `scripts/check-run700-plan1-4-reconciliation.mjs` to validate the current 288 Testnet + 11 Mainnet-only source layout and the exact 287-row Mainnet review overlay. It now rejects missing files, extra files, duplicate manifest entries, and environment-crossing classifications.
- Updated `scripts/check-repository-consistency.mjs` to exclude `.reconciliation` historical source variants from the active import graph.
- Updated `scripts/check-run696-plans1-4.mjs` to validate checksum inventory structure and manifest path coverage without falsely requiring identical counts or claiming final Plan 6 hash binding.
- Added `scripts/check-no-merge-conflict-markers.mjs` and its shared scanner `scripts/lib/merge-conflict-marker-scan.mjs`.
- Added `scripts/test-no-merge-conflict-markers.mjs` and wired the guard/test before static and prebuild checks.
- Added the merge-conflict guard before dependency-lock parsing in both CI jobs and the dependency-security workflow.
- Added this branch reconciliation report and refreshed the deployment-repair instructions.

### Focused results on the exact local candidate

| Check | Result |
|---|---:|
| Active merge-conflict marker scan | 0 markers; 4,374 text files scanned |
| Merge-conflict scanner regression | 4 assertions passed |
| Repository consistency / active import graph | 6/6; 2,316 files; 0 unresolved imports |
| Dependency-lock integrity | Passed |
| Project truth | 11/11 |
| Mainnet migration release gate | Passed; Mainnet remains manually gated |
| Migration layout | Testnet 288 / Mainnet-only 11; passed |
| Migration layout regression | 5/5 |
| RUN683 Mainnet isolation | 17/17 |
| RUN684 Mainnet boundary | 28/28 |
| RUN696 Plans 1–4 evidence contract | 17/17 |
| RUN696 Plans 1–4 evidence contract | 17/17 |
| RUN698 CI acceptance contract / regression | 16/16 and 14/14 |
| RUN700 Plans 1–4 reconciliation | 27/27 |
| RUN700 release-gate regression | 13/13 |
| RUN700 migration reconciler regression | 16/16 |
| RUN699 Plan 6 release gate | Correctly BLOCKED; Plans 1, 3, 4 and 5 remain open |
| RUN745 wallet/subscription contract | Passed |
| RUN746 community report shortcut | Passed |
| RUN747 Pi-only Marketplace UI | Passed |
| RUN748 Pi-only Community fee | Passed |

### Verification still required

- Full dependency-backed `npm ci`, `npm run verify:static`, TypeScript, ESLint, production build and Vercel build on **Node.js 24.15.0** for this exact archive. The local container only has Node.js 22.16.0; dependency installation timed out, and the static suite stopped when the `typescript` package was unavailable. Do not label the exact archive fully CI-certified.
- Plan 6 must regenerate `RELEASE-SOURCE-MANIFEST.json` and `SHA256SUMS.txt` against the exact final release candidate. The existing RUN696 Plan 4 records are deliberately retained as historical evidence and are not a checksum certification for this updated ZIP.
- A fresh Vercel Preview build for the current `testnet` head `bd6512c` and a review of the current Vercel project/branch configuration.
- Testnet Pi Browser and two-account/device acceptance before Mainnet promotion.
- Fresh Mainnet migration-history reconciliation. The source contract records 137 live history rows, 10 exact source mappings, and **127 unmatched rows**. RUN684 remains `REVIEW_REQUIRED_NOT_APPROVED`; no SQL should be applied until original source hashes, deployed commits, schema effects and a disposable PostgreSQL 17 rehearsal are reconciled.
- Explicit Mainnet owner approval and same-commit Testnet-first acceptance.

## Branch operating policy

1. Keep `testnet` and `main` as the only canonical environment branches.
2. Do not merge `main` into `testnet` or `testnet` into `main` as a bulk history merge. Promote the reviewed source tree through a controlled Testnet-first release process.
3. Cherry-pick only a verified, still-missing change from a topic branch. Require the relevant static contract and CI result before it is considered absorbed.
4. Keep Testnet-only SQL under `supabase/migrations/` and Mainnet-only SQL under `supabase/migrations-mainnet/`; use the policy/manifest checks to prevent cross-environment promotion.
5. Enable GitHub branch protection and require CI plus dependency-security checks on both canonical branches before routine promotion. Both branches were unprotected at audit time.
6. Archive or delete obsolete topic branches only after checking open PRs, unique commits and owner approval. No branch cleanup was performed by this audit.
7. Never force-push to `main` or `testnet`. Never apply Supabase migrations as part of source reconciliation.

## RUN750 addendum — Mainnet withdrawal lockdown (18 December 2026)

- Created branch `run750-mainnet-withdrawal-lockdown-20261218` from the reconciled Mainnet candidate branch `fix/mainnet-10-weaknesses-20261218`.
- Opened draft PR [#27](https://github.com/greenhavenreg-cmd/GREENHAVEN/pull/27) against `main`; it is not merged.
- Added explicit false Mainnet release-contract switches for PI earnings withdrawals, legacy GHC-to-Pi withdrawals, request creation, execution, operator settlement and outgoing A2U.
- Added server-side Mainnet denials to the legacy GHC withdrawal and operator settlement routes, withdrawal PIN and PIN-recovery endpoints, and hid withdrawal UI and reservation-release controls from the Mainnet wallet/earnings dashboard.
- Added the withdrawal regression checker to `prebuild:checks`, `verify:static` and `audit:mainnet-release`.
- GitHub branch source parity inspection passed 17/17 assertions. Local focused withdrawal checks passed 16/16.
- Vercel automatically queued multiple deployments in the `greenhaven-testnet` project for individual branch commits. Duplicate queued/building deployments were canceled; the final head preview remains queued. No Mainnet Production deployment was created or promoted.
- Full local static verification reached `check-frontend-button-semantics.mjs` and stopped because the workspace has no installed `typescript` package. Node 22.16.0 is also below the pinned Node 24.15.0 requirement. Full CI/build acceptance is still pending.
- No Supabase migrations were applied. Mainnet migration release remains held with 127 unmatched history rows in the dated snapshot. Mainnet withdrawals remain disabled.
