# GreenHaven full branch reconciliation — 18 December 2026

**Repository:** `greenhavenreg-cmd/GREENHAVEN`
**Remote branch count:** 28 (26 topic branches plus `main` and `testnet`)
**Open pull requests:** 10
**Main branch head:** `9d4b5709014f`
**Testnet branch head:** `bd6512cdb7bc`
**Clean Mainnet source parent selected for local candidate:** `3d5e521b04d7`
**Unresolved active conflict-marker files on remote `main`:** 25

## Executive disposition

The remote `main` tip is not a safe build source: it contains unresolved merge-conflict markers in active project files, including an invalid package manifest. The local Mainnet candidate therefore starts from the clean first parent of that merge commit; it does not pretend the remote merge commit is repaired. Testnet is reconciled from its own branch tip. No remote GitHub branch or pull request was mutated. Vercel ignore-build settings were corrected for strict Mainnet/Testnet branch separation; no deployment or Supabase database was changed.

The two environment source trees remain independent. Mainnet keeps its own migration overlay and Pi-only release contract; Testnet keeps its own migration apply order and preview profile. No Mainnet migration was applied.

## Branch inventory and dispositions

| Branch | Commits not contained in main/testnet | In main? | In testnet? | Latest commit | Disposition |
|---|---:|:---:|:---:|---|---|
| `audit/mainnet-engagement-truthfulness` | 2 | no | no | cbf0fe98 2026-12-15 fix(engagement): protect telemetry trust labels | Focused telemetry-truthfulness fix; keep for targeted review and tests. |
| `chore/mainnet-security-remediation-2026-12-10` | 14 | no | no | 9ae04fce 2026-12-10 chore: label the Mainnet application package clearly | Security remediation topic; review each diff against current candidate and run exact-candidate CI before merge. |
| `export/greenhaven-full-source-20261216` | 1 | no | no | 6e3bbc44 2026-12-16 chore: add temporary Greenhaven source export workflow | Backup/export workflow only; do not merge into application source. |
| `feat/run680-storage-media-experience-20261211` | 22 | no | no | 8a320d69 2026-12-11 ci: include full lint verification in RUN679 remediation | Duplicate pointer to PR #6 head 8a320d69; keep one canonical PR, archive duplicates after closure. |
| `feat/run681-atlas-product-experience-20261211` | 22 | no | no | 8a320d69 2026-12-11 ci: include full lint verification in RUN679 remediation | Duplicate pointer to PR #6 head 8a320d69; keep one canonical PR, archive duplicates after closure. |
| `feat/shared-presence-activity-mainnet-20261216` | 0 | yes | no | 26b28719 2026-12-16 Align profile navigation tabs with premium card system | Already contained in Mainnet history; retain as traceability ref. |
| `feat/shared-presence-activity-testnet-20261216` | 0 | no | yes | fea157c1 2026-12-16 Align profile navigation tabs with premium card system | Already contained in Testnet history; retain as traceability ref. |
| `fix/main-withdrawal-gate-regression-2026-12-12` | 2 | no | no | c34ee3d9 2026-12-12 test: align wallet source regression with four-flag withdrawal guard | PR #9; focused regression checks incorporated; close as superseded after review. |
| `fix/mainnet-auth-completion-2026-12-11` | 22 | no | no | 54801850 2026-12-11 chore(auth): align final checklist inventory spacing | PR #5; CI green; hold for Pi Browser auth acceptance and migration provenance review. |
| `fix/mainnet-community-report-shortcut-20261216` | 21 | no | no | e244a7de 2026-12-16 docs(economy): clarify dual-network Pi-only commerce policy | Paired Mainnet/Testnet feature repair; preserve both, require cross-environment tests before merge. |
| `fix/run440-vercel-prebuild-isolation-20261211` | 22 | no | no | 8a320d69 2026-12-11 ci: include full lint verification in RUN679 remediation | Duplicate pointer to PR #6 head 8a320d69; keep one canonical PR, archive duplicates after closure. |
| `fix/run679-mainnet-compliance-readiness-20261211` | 30 | no | no | ab603c7c 2026-12-11 docs: record 16 Mainnet wallet RPC errors and suppression | PR #7; draft; both CI and dependency audit fail; retain as evidence, do not merge. |
| `fix/run682-vercel-secret-scan-mainnet-docs-20261211` | 13 | no | no | 7b2a5b61 2026-12-11 test(compliance): detect missing Pi-only GHC spend and transfer gates | PR #8; documentation/secret-scan work incorporated into candidate; close as superseded after review. |
| `fix/testnet-community-report-shortcut-20261216` | 6 | no | no | a4050c93 2026-12-16 test(community): make report shortcut assertion robust | Paired Mainnet/Testnet feature repair; preserve both, require cross-environment tests before merge. |
| `fix/testnet-pi-only-marketplace-ui-20261216` | 12 | no | no | 5fde386d 2026-12-16 docs(economy): clarify dual-network Pi-only commerce policy | Testnet-only UI branch; verify parity with server-side Pi-only policy before merge. |
| `profile-public-access-mainnet-2026-12-14` | 30 | no | no | a8a2b276 2026-12-14 fix(ci): correct merge-marker line scanning | PR #10/#11 overlap; PR #11 is canonical; hold until CI and two-account Pi Browser acceptance pass. |
| `profile-public-access-repair-2026-12-14` | 59 | no | no | 0396d963 2026-12-14 test(profile): align action checks with server-authoritative toggles | PR #10/#11 overlap; PR #11 is canonical; hold until CI and two-account Pi Browser acceptance pass. |
| `reconcile/mainnet-release-gate-20261216` | 1 | no | no | a76d6003 2026-12-16 ci(mainnet): enforce Supabase migration release gate during prebuild | Reference-only migration reconciliation branch; do not merge; Mainnet release remains held. |
| `recovery/testnet-session-test-isolation-20261210` | 5 | no | no | e20f646a 2026-12-10 RUN651: avoid reserved module identifier in lint test | PR #1; port focused tests only; hold PR until dependency audit is green. |
| `run-mainnet-audit-20261214` | 3 | no | no | 1d727ba4 2026-12-14 docs(mainnet): record rehearsal environment blocker | PR #12; read-only schema audit; keep draft until all source/live-history gaps are evidenced. |
| `run691-user-messaging-delivery-20261214` | 8 | no | no | 9925695a 2026-12-14 test(messaging): include RUN691 delivery guard in static verification | PR #13; messaging checks/features are present in candidate; do not merge branch wholesale because it inherits PR #11 profile changes. |
| `run733-community-repair-mainnet-20261214` | 0 | yes | no | 4109511d 2026-12-14 Include isolated Mainnet migration sources in wallet cache test fixtures | Already contained in Mainnet history; retain as traceability ref. |
| `run733-community-repair-testnet-20261214` | 0 | no | yes | 9e17c232 2026-12-14 Add static contracts for Mainnet daily claim safety and migration isolation | Already contained in Testnet history; retain as traceability ref. |
| `unused-prod` | 0 | yes | yes | 702eeb4e 2026-11-20 VJBJL | Already contained in Mainnet history; retain as traceability ref. |
| `verify/mainnet-community-report-shortcut-20261216` | 6 | no | no | b51169a7 2026-12-16 test(community): make report shortcut assertion robust | Verification-only evidence branch; retain, do not merge into product source. |
| `verify/testnet-community-report-shortcut-20261216` | 6 | no | no | a4050c93 2026-12-16 test(community): make report shortcut assertion robust | Verification-only evidence branch; retain, do not merge into product source. |

## Open pull requests

| PR | Scope | CI | Dependency audit | Disposition |
|---:|---|---|---|---|
| #1 | Testnet session/test isolation | Pass | Fail | Keep draft; port focused tests only and fix dependency audit before merge. |
| #5 | Mainnet Pi authentication completion | Pass | Pass | Keep open for final auth-diff review, migration provenance and two-account Pi Browser acceptance. |
| #6 | Vercel prebuild/dependency remediation | Pass | Pass | Superseded by current Node 24/Next 15 candidate; three branch names point to the same head. Close after exact-candidate verification. |
| #7 | Mainnet Pi-only compliance | Fail | Fail | Keep draft; core policy hardening is incorporated in RUN749, but do not merge the stale branch. |
| #8 | Mainnet secret scan and Pi compliance audit | Pass | Pass | Documentation and audit work incorporated and corrected in candidate; close as superseded after review. |
| #9 | Withdrawal/wallet regression checks | Pass | Pass | Focused checker files are already present; close as superseded after final verification. |
| #10 | Public profile experience | No runs | No runs | Superseded by broader PR #11; retain only until PR #11 is validated, then close. |
| #11 | Cross-user profiles, follows, likes and messaging | Fail | Pass | Keep open; repair CI and complete two-account Pi Browser tests. Keep its profile migration Testnet-only. |
| #12 | Mainnet live-schema readiness audit | Fail | Pass | Keep draft; read-only evidence only; no migration or schema mutation until unmatched history is resolved. |
| #13 | Cross-device messaging and attachments | Pass | Pass | Messaging delivery checks/features are present in candidate; do not merge wholesale because the PR inherits PR #11 profile changes. |

## Migration and release boundary

- Mainnet source inventory: 288 shared/root migrations plus 11 isolated Mainnet-only migrations; combined manifest contains 299 source rows. The Mainnet review overlay contains 287 rows; all 12 Testnet-only migrations are intentionally outside that overlay.
- Mainnet live migration history: 137 rows; 10 exact source mappings; 7 normalized-SQL candidates; 127 unmatched rows; 120 remain unresolved after normalized-candidate review.
- RUN684 atomic Pi reservation migration exists and verifies locked listing currency, but remains held for disposable PostgreSQL 17 rehearsal, concurrency testing and explicit Mainnet approval. It is not applied.
- RUN679 source SQL remains absent from the canonical source inventory. The applied live-history record is non-replayable until its original SQL is recovered and hashed.
- The profile-media authorization migration has a live/source byte and SHA mismatch; it remains quarantined for source recovery and must not be replayed.
- No Supabase migrations, deployments, branch merges, pushes or Vercel settings changes were performed.

## Acceptance still required

1. Exact-candidate GitHub Actions on pinned Node.js 24.15.0 for both environment branches.
2. Complete static verification, typecheck, lint and production build for both candidates.
3. Disposable PostgreSQL 17 rehearsal and concurrency tests for RUN684; no production apply during this reconciliation.
4. Pi Developer Portal/Mainnet app registration, HTTPS/domain validation and two-account Pi Browser payment/auth acceptance.
5. Testnet preview validation, including separate accounts/devices and confirmation that Mainnet-only flags/migrations do not leak into Testnet.
6. Final human review of the held profile, audit, community-shortcut and security-remediation topic branches before any merge.

## Current candidate verification

- The archive/documentation index checks pass: 55 historical documents and 66 release documents indexed; 0 missing index entries.
- Pi-only commercial debit contract check passes 9/9; the broader Mainnet compliance audit still reports the RUN684 rehearsal/approval blocker and manual Pi Portal acceptance items.
- Full static/typecheck/lint/build results are recorded separately in the final reconciliation report after completion.


## Final validation and operational dispositions — 18 December 2026

### Reconciliation result

- Remote branch inventory: 28 refs (26 topic branches plus `main` and `testnet`); 10 open pull requests.
- Remote `main` contains 25 active files with unresolved merge markers. Remote `testnet` contains zero. Both prepared candidates contain zero active conflict markers: Mainnet scan 3,796 files; Testnet scan 3,783 files.
- The broken `main` merge commit is `9d4b5709014f`; its clean Mainnet source parent is `3d5e521b04d7`. The Testnet candidate is based on `bd6512cdb7bc`. The merge parents differ across 415 paths: the Mainnet candidate retains the Mainnet parent where appropriate, explicitly resolves 25 paths, and does not wholesale merge Testnet-only migrations or release overlays into Mainnet.
- `git diff --check` passes in both candidates. No unmerged index entries remain.

### Exact-candidate verification

Both candidates were tested separately with Node.js 24.24.0 (within the declared `^24.15.0` engine range) and Next.js 15.5.29:

| Check | Mainnet | Testnet |
|---|---:|---:|
| `npm run verify:static` | PASS | PASS |
| Prebuild checks | 671/671 PASS | 671/671 PASS |
| `npm run typecheck` | PASS | PASS |
| `npm run lint` | PASS, 0 warnings | PASS, 0 warnings |
| `npm run build` | PASS | PASS |
| `npm audit` | 0 vulnerabilities | 0 vulnerabilities |
| Documentation archive index | 4/4 PASS | 4/4 PASS |
| Historical documents indexed | 55 | 55 |
| Release documents indexed | 66 | 66 |
| Missing indexed documents | 0 | 0 |

The focused Mainnet Pi-only commercial-spend guard passes 9/9. The messaging premium and marketplace payment paths return HTTP 403 for a Mainnet GHC policy denial; both ledger spend routes map the denial to 403; seller payout intake rejects non-Pi currency. A deterministic policy denial releases a marketplace payment claim, while ambiguous spend outcomes retain the claim for recovery. The durable attachment type now includes GIF, matching the owned-media validation contract.

### Mainnet approval is still held

The Pi Mainnet compliance audit reports 19 controls passed and one blocker. The atomic Pi reservation migration remains held for a disposable PostgreSQL 17 rehearsal, concurrency tests and explicit Mainnet approval. Mainnet live migration history still has 137 observed rows, 10 exact source mappings, seven normalized-SQL candidates and 127 unmatched rows (120 unresolved after normalized-candidate review). RUN684 is not approved or applied. RUN679 source SQL remains unrecovered from the canonical source inventory; the profile-media authorization migration remains quarantined because its source/live bytes and SHA-256 do not match. No Supabase migration was applied.

Both static logs also report that `GH_PAYOUT_CONSENT_EPOCH` is unset or invalid, so payout re-consent is not enforced. An operator must supply the policy-approved ISO-8601 UTC effective date in the appropriate Vercel environments. No date was invented or configured in this reconciliation.

### Vercel project separation

The Vercel ignore-build settings were corrected without triggering a deployment or changing secrets:

- `greenhaven` (Mainnet) builds only `main`; all other refs are ignored.
- `greenhaven-testnet` ignores `main`; `testnet` and other non-main refs build as Preview deployments.
- The Testnet domain `greenhaven-testnet.vercel.app` is pinned to the `testnet` branch.

The previous Mainnet and Testnet-project Production deployments sourced from the broken `main` commit remain failed historical deployments; no new deployment was triggered. The next branch pushes should be reviewed in GitHub Desktop before Vercel is allowed to build them.

### Open pull-request dispositions

These are recommendations only. No pull request was merged or closed and no remote branch was modified.

| PR | Latest GitHub CI / dependency audit | Disposition |
|---|---|---|
| #1 Testnet session-test isolation | Pass / Fail | Keep open until the dependency audit is green; retain only the focused Testnet test changes. |
| #5 Mainnet auth completion | Pass / Pass | Keep for Mainnet auth review and Pi Browser acceptance; do not merge without two-account verification. |
| #6 dependency/prebuild remediation | Pass / Pass (RUN679 remediation also passed) | Candidate contains the relevant dependency and prebuild hardening; close only after the reconciled candidate is pushed and remote CI passes. |
| #7 RUN679 Mainnet compliance readiness | Fail / Fail | Hold; source recovery and Mainnet migration-release blockers remain. Do not merge wholesale. |
| #8 RUN682 Pi compliance/docs/secret-scan | Pass / Pass | Updated audit and documentation checks are represented in the candidate; close only after candidate push and remote CI review. |
| #9 withdrawal/wallet regression | Pass / Pass | Focused withdrawal and wallet checks are represented in the candidate; close after candidate push and CI review. |
| #10 public-profile access repair | No runs / No runs | Duplicate/overlap with broader #11; supersede after #11 acceptance, no merge. |
| #11 public-profile access Mainnet | Fail / Pass | Keep open; repair CI and complete two-account Pi Browser acceptance. Keep its profile migration Testnet-only. |
| #12 Mainnet live-schema audit | Fail / Pass | Keep draft; read-only evidence only until unmatched live migration history is reconciled. |
| #13 messaging delivery/attachments | Pass / Pass | Keep open for cross-device and attachment acceptance; do not merge wholesale because it overlaps profile work in #11. |

### What was not done

No GitHub push, merge, branch deletion, PR close, Supabase migration, Vercel deployment or production release was performed. The only remote change was the two Vercel ignore-build settings described above. Both source trees remain local working candidates for review and GitHub Desktop submission.
