# RUN698 — Plan 5 Full Verification

**Candidate:** `gh-connect@0.338.278`  
**Parent:** RUN697 / `0.338.277`  
**Status:** Verification in progress; release acceptance NOT established.

## Objective

Plan 5 establishes a reproducible, fail-closed acceptance pipeline for the exact candidate. It distinguishes source-level checks from dependency-backed CI, runtime/database evidence, browser acceptance, and deployment evidence. A green static suite alone is not production approval.

## Work implemented

- Added `scripts/check-run698-plan5-verification.mjs` to assert the required CI acceptance controls remain wired.
- Added `scripts/test-run698-plan5-verification.mjs` to regression-test critical CI protections.
- Registered both RUN698 checks in `verify:static` and `prebuild:checks`.
- Kept CI on exact Node `24.15.0`, read-only repository permissions, non-persisted checkout credentials, clean lockfile install, static checks, RLS/SECURITY DEFINER source checks, TypeScript, lint, safety scan and production build.
- Kept the separate dependency workflow fail-closed on any reported npm vulnerability.
- Separated final archive hash verification from static verification. Some legacy static-suite generators rewrite generated audit reports; release hashes must be verified after verification is complete, during Plan 6 packaging. This avoids a false static-suite failure caused by a generated report changing after the package manifest was created.
- No deployment, database migration, Vercel configuration change, payout, wallet action, GitHub push or merge was performed.

## Evidence actually obtained in this work session

| Check | Result |
|---|---|
| RUN697 production environment purity | 11/11 passed |
| RUN683 Mainnet isolation | 16/16 passed |
| RUN684 Mainnet boundary | 28/28 passed |
| RUN694 Mainnet payout isolation | 16/16 passed |
| RUN689 release parity | 19/19 passed |
| RUN690 Testnet release readiness | 42/42 passed |
| RUN679 dependency remediation contract | 13/13 passed |
| RLS source coverage | Passed: 202 tables explicitly enabled; policy review 150 defined / 52 allowlisted for operator or service-role review |
| SECURITY DEFINER source audit | Passed: 614 declarations checked for search_path and PUBLIC execute revoke |
| RUN695 route-level Mainnet RPC isolation | Passed with the repository's required TypeScript loader; zero forbidden RPC/network calls |
| RUN698 CI acceptance contract | 14/14 passed |
| RUN698 CI regression | 12/12 passed |
| Prebuild inventory | 649 checks discovered in dry-run mode; not executed |
| Dependency lock integrity | Passed |
| Full `npm run verify:static` | The monolithic command exceeded the local 300-second execution limit. Chunked rerun: first 600 of 692 commands passed across six complete chunks; the final chunk stopped when a source checker attempted to import `typescript` and `node_modules` was absent. Remaining commands are unverified. |
| RUN696 release evidence contract | 17/17 passed after separating structural source checks from final Plan 6 package-hash verification |
| Run #301 release integrity | 20/20 passed after updating the current worklog scope for the new candidate |
| Documentation hygiene | Passed after indexing the RUN698 Plan 5 report |

## Hard blockers — not completed

1. Local runtime is Node `22.16.0`; repository and CI require exact Node `24.15.0`.
2. Dependencies are not installed in this workspace; `node_modules` is absent. The chunked static suite consequently stopped at a checker that imports `typescript`. Dependency-backed TypeScript, ESLint, safety scan and Next.js production build were not run on this candidate.
3. The full static suite is not complete: 600/692 commands in the chunked run passed, and the remaining commands must complete in candidate CI (workflow timeout 30 minutes).
4. Online npm audit was not run in this environment. The dedicated CI security workflow must report zero findings and a successful registry response.
5. Exact-candidate GitHub CI has not run; prior base-commit CI does not certify this candidate.
6. Testnet Preview, browser/mobile, Pi Browser authentication/payment and operator acceptance remain outstanding.
7. Live database RLS/grants/catalog state and migration compatibility remain separate prerequisites; source inspection is not remote database proof.
8. The pinned Node runtime check was executed locally and correctly rejected Node `22.16.0`; this is an environment blocker, not a project regression.

## Acceptance disposition

- **Plan 5:** IN PROGRESS — CI acceptance contract and targeted source/runtime-isolation checks strengthened; exact-candidate full CI acceptance outstanding.
- **Testnet:** no new deployment or runtime approval claimed.
- **Mainnet:** NOT APPROVED; payouts and wallet execution remain disabled.
- **Plan 6 packaging:** HELD until Plans 1–5 are closed. Do not treat current source manifests or any previous ZIP as the final RUN698 release archive.
