# RUN725 — Whole-codebase and dual-environment audit

**Candidate:** `gh-connect@0.338.283` (RUN700 shared release train; RUN725 visual/audit derivative)  
**Audit date:** 2026-12-13  
**Baseline:** User-supplied RUN723 archive, carried through RUN724/RUN725 local candidate  
**Disposition:** Source-level audit and local repairs completed. Not release-certified. No GitHub push, Vercel deployment, Supabase reactivation, database migration, Mainnet action or financial operation was performed.

## 1. Executive result

The source has a strong collection of existing identity, wallet, payment, authorization, RLS, rate-limit, migration and Testnet/Mainnet boundary checks. The audit found and repaired release metadata drift, a false-positive import scanner, stale ecosystem registry expectations, and a missing Jobs service upgrade context. New dual-environment source checks are now wired into both `verify:static` and `prebuild:checks`.

The project is **not approved for Testnet release or Mainnet promotion**. The current workspace integrations do not point to the canonical project identities recorded by the source, both connected Supabase projects are inactive, and the full exact-candidate Node 24.15.0 build/browser/database acceptance has not been completed.

## 2. Repairs made

### 2.1 Release identity synchronization

Synchronized the current candidate identity to `0.338.283` across:
- `package.json` and `package-lock.json`
- `lib/app-release.ts`
- `config/release-parity.json`
- `config/mainnet-release-contract.json`
- `config/release-plan-status.json`
- `README.md`, `docs/PROJECT_TRUTH.md`, `docs/SOURCE_OF_TRUTH.md`, `docs/CURRENT_BUILD_CONTEXT.md`
- `VERIFIED_MANIFEST.txt`
- `docs/UPGRADE-WORKLOG-0.338.283.md`

Changed the RUN700 reconciliation assertion to validate the semantic package version rather than pinning the superseded patch version `0.338.282`. Historical RUN700 remains the shared release train; RUN725 identifies this visual/audit derivative.

### 2.2 Architecture scanner correction

The RUN585 import scanner used a multiline expression that could span from an actual import declaration into a later string literal passed to a file-reading helper. It therefore reported two false unresolved imports for RUN720/RUN721 CSS paths. Static import parsing is now line-bounded. The regenerated architecture inventory reports:

| Measure | Result |
|---|---:|
| Source files | 2,298 |
| App Router entrypoints | 356 |
| Page files | 14 |
| API route handlers | 336 |
| Component files | 239 |
| CSS files | 18 |
| Local import edges | 3,992 |
| Unresolved local imports | 0 |
| Executable import cycles | 0 |
| Type-coupled components | 1 |

This is a source-graph analysis, not proof of runtime module loading or bundler output.

### 2.3 Ecosystem service coverage

The actual canonical registry has 44 services across 10 categories: 18 Active and 26 Coming Soon. Old tests expected 43 services, 16 Active and 27 Coming Soon. Updated those tests and the thirty-track coverage contract. Added a service-specific Jobs context to the upgrade plan, so all 44 registered services now have 30 tailored workstreams (1,320 scoped objectives).

### 2.4 Dual-environment guard

Added `scripts/check-run725-dual-environment-integrity.mjs`, wired into `verify:static` and `prebuild:checks`. It verifies:
- Testnet profile + Pi Testnet + sandbox, separately from Mainnet profile + Pi Mainnet + sandbox disabled.
- Distinct canonical Supabase project refs and the Mainnet URL/ref match.
- Mainnet payout, withdrawal, GHC transfer/seller payout and Paystack transfer rails remain disabled by default.
- Mainnet excludes Testnet-only unlock/A2U selectors.
- Testnet A2U remains Testnet-only and unattended execution remains off.
- Testnet migration workflow is read-only and targets only the canonical Testnet ref.
- Mainnet migration workflow remains manual/source-only with no database credentials or mutation commands.
- Mainnet-only SQL remains excluded from Testnet apply order.
- Shared release contract requires separate Vercel/Supabase projects, separate migration histories/credentials and explicit human Mainnet promotion.

## 3. Verification results

| Gate / regression | Result |
|---|---:|
| RUN725 visual implementation contract | 31/31 PASS |
| RUN725 dual-environment integrity | 16/16 PASS |
| RUN700 source reconciliation | 22/22 PASS |
| RUN700 plan-gate regression | 13/13 PASS |
| RUN700 migration reconciler regression | 16/16 PASS |
| RUN690 Testnet release readiness | 42/42 PASS |
| RUN690 Testnet preflight regression | PASS |
| RUN689 shared release parity | 19/19 PASS |
| RUN585 architecture gate | 17/17 PASS |
| RUN578 foundation gate | 20/20 PASS |
| RUN638 productivity team platform | 57/57 PASS |
| RUN683 Mainnet isolation | 16/16 PASS |
| RUN684 Mainnet boundary | 28/28 PASS |
| RUN694 Mainnet payout isolation | 16/16 PASS |
| RUN695 route-level Mainnet RPC isolation | PASS; blocked routes made zero forbidden RPC/network calls |
| RUN697 production environment purity | 22/22 PASS |
| RUN332 audit remediation | 16/16 PASS |
| Pi environment classification | 7/7 PASS |
| Static RLS source coverage | 202 executable table names have explicit RLS enablement; 150 tables have policy definitions; 52 no-policy tables are explicitly allowlisted for operator/service-role review |
| SECURITY DEFINER source audit | 614 declarations include `SET search_path` and a matching PUBLIC execute revoke |

**Important limitation:** RLS and SECURITY DEFINER results are source-level checks. They do not prove deployed policy correctness, effective grants, function ownership/overload ACLs, or the live database catalog.

`npm run verify:static` was run repeatedly. It progressed through the broad source regression suite and exposed/facilitated the repairs above, but the complete command did not finish within the available 300-second execution window. It is therefore not reported as a full-suite PASS. The run reached the phase-14 static verification section before timing out on a later check. A fresh uninterrupted run remains required.

## 4. Critical external blockers

### 4.1 Supabase project binding mismatch — release blocker

The connected Supabase inventory currently returns:

| Display name | Connected project ref | Status |
|---|---|---|
| GH Connect Testnet Supabase | `tpckwgdsjlkzscjlxiwe` | INACTIVE |
| GH Connect Mainnet Supabase | `rrrtjowuldcpbjobbpic` | INACTIVE |

The canonical source migration policy and environment configuration instead identify:
- Testnet: `jhlsjnmfpakvibuuoygx`
- Mainnet: `zvxymzwahfafeuyxvpzz`

The source's historical Mainnet reconciliation explicitly marks `rrrtjowuldcpbjobbpic` as superseded by `zvxymzwahfafeuyxvpzz`. The connected project names are not sufficient evidence to repoint canonical migration history. Do not reactivate, repoint, migrate or alter credentials until the intended project targets are explicitly confirmed and the connector is linked to those exact refs.

Because both connected projects are inactive and mismatched, current live migration histories, schemas, RLS, grants, storage buckets, extensions, cron jobs and database functions are unverified. Earlier active-schema/history snapshots are historical evidence only.

### 4.2 GitHub/Vercel repository binding mismatch — release blocker

Vercel project `gh-connect-5p3o` is connected to `euclidaboGH/GH-CONNECT`, branch `testnet`. The source build context names `greenhavenreg-cmd/GREENHAVEN`, branch `testnet`, as canonical. The connected GitHub repository listing returned zero accessible repositories in this audit session. Do not push or deploy until the canonical repository and Vercel integration are reconciled.

### 4.3 Node/build/browser verification — release blocker

- Repository requires Node `24.15.0`; local runtime is Node `22.16.0`.
- `node_modules` is absent.
- Exact-candidate `npm ci`, TypeScript, ESLint, Next.js production build, online dependency audit and Playwright browser tests were not completed.
- No authenticated screenshots were captured for the 12 services, both themes and 320/360/375/390/412px widths. The prior source-level UI checks are not rendered-browser acceptance.

### 4.4 Migration source and live history

- Source inventory: 279 Testnet migrations + 1 Mainnet-only migration (280 total).
- Manifest classification: 127 REQUIRED, 1 REQUIRES_APPROVAL, 2 PROPOSAL, 149 REVIEW_REQUIRED, 1 MAINNET_ONLY.
- RUN679 Mainnet remote history has a missing original SQL source and remains `SOURCE_SQL_MISSING_DO_NOT_REPLAY`.
- Duplicate remote migration history records and unresolved source-to-history/effect reconciliation remain blockers.
- RUN684 Mainnet-only SQL remains held for disposable PostgreSQL 17 rehearsal and explicit approval.
- No migrations were applied, repaired or replayed in this audit.

### 4.5 Two live-route RPC source gaps

`gh_call_incoming_for_user` and `gh_discovery_candidates` are called by server routes but have no canonical migration or held SQL proposal source in this archive. They are explicitly tracked in `scripts/check-run510-rpc-source-drift.mjs`; the guard passes because the gaps are disclosed, not because the functions are proven available or safe in either database. Their original SQL definitions and live catalog behaviour must be recovered from the correct active project/repository before release. Do not invent replacement SQL or replay an unverified function definition.

## 5. Dual-environment release posture

**Testnet:** Source configuration is explicitly sandbox/Testnet. Testnet-only manual A2U is separately gated; unattended execution remains off. Testnet migration automation is read-only. Testnet cannot be certified until the canonical Testnet Supabase project is correctly connected/active, remote history is reconciled, disposable PostgreSQL 17 rehearsal passes, exact-candidate CI passes and operator/browser/Pi Browser acceptance is completed.

**Mainnet:** Pi Mainnet is explicit and sandbox is disabled in the Mainnet profile. Pi A2U, payout requests/execution, unattended payouts, GHC withdrawals/transfers/seller payouts and Paystack transfers remain disabled by default. Mainnet migration workflow is manual/source-only. Mainnet remains **NOT APPROVED** and cannot be promoted until Testnet passes, Mainnet schema/storage prerequisites are reviewed and explicit approval is given.

## 6. Final disposition

This audit fixes the source-level inconsistencies that could be corrected safely without guessing remote state. It does not certify the deployed systems. The candidate is **NOT READY for Testnet release** and **NOT APPROVED for Mainnet**.

Next required actions, in order:
1. Confirm the canonical Testnet and Mainnet Supabase project refs and reconnect the workspace to those exact projects; keep both inactive until explicit approval to reactivate.
2. Reconcile GitHub canonical repository and Vercel project linkage.
3. Recover the two missing RPC source definitions from the authoritative project/repository and compare their effects before adding canonical source.
4. Complete exact-candidate Node 24.15.0 install, full static suite, typecheck, lint, security audit and production build.
5. Complete browser/device/Pi Browser acceptance for all 12 services, both themes and all five mobile widths.
6. Reconcile all Testnet/Mainnet migration histories and run isolated PostgreSQL 17 upgrade/rollback/concurrency rehearsals.
7. Only then request Testnet deployment approval. Mainnet remains a separate later human approval.
