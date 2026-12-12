# RUN696 — Plans 1–4 live reconciliation and release candidate

**Package candidate:** `gh-connect@0.338.276`  
**Repository:** `greenhavenreg-cmd/GREENHAVEN`  
**Target branch:** `testnet`  
**Source base commit:** `7b95924c14045b983a44a9295a8decb754d26061` (RUN693 / 0.338.274)  
**Previous local candidate:** RUN695 / 0.338.275  
**Status:** Local source candidate and live-evidence report. Not pushed, merged, production-certified, or approved for Mainnet promotion.

## Executive result

Plans 1–4 have been reviewed together and the release record, version identity, automated evidence contract, and source packaging have been updated. The live checks also exposed blockers that were not visible in the source-only candidate. This package is therefore a **verification-backed review candidate with open acceptance blockers**, not a fully verified release or a production-ready build.

No Supabase migrations were applied; no migration history was edited; no Vercel environment variable was changed; no secrets were read into the report; no wallet, payout, ledger, payment, deployment, promotion, PR merge, or Git push operation was performed.

## Plan 1 — Environment and financial isolation

### Confirmed live separation

| Boundary | Testnet | Mainnet |
|---|---|---|
| Supabase project | `jhlsjnmfpakvibuuoygx` | `zvxymzwahfafeuyxvpzz` |
| Supabase status | `ACTIVE_HEALTHY` | `ACTIVE_HEALTHY` |
| PostgreSQL | 17.12.0.000 | 17.12.0.002 |
| Vercel project | `greenhaven-testnet` (`prj_16pxyeNEBw7UPbiotf1xGmMnsTU5`) | `greenhaven` (`prj_Pl1B1Ho0ltvqIfC65sHpzRQPDhti`) |
| Intended target | Preview, branch `testnet` | Production |
| Pi network | `testnet` | `mainnet` |
| Pi sandbox | `true` | `false` |
| Supabase URL | Testnet project URL | Mainnet project URL |

The Testnet Preview environment variables are branch-scoped to `testnet`; the observed network, sandbox and Supabase URL resolve to the Testnet project. The Mainnet Production environment resolves to the Mainnet Pi network, production mode, non-sandbox Pi API and Mainnet Supabase URL. The two projects use different public Pi client IDs. Secret environment-variable values were not retrieved or included in this report.

### Financial gates

- Testnet's four A2U request/execution flags are present and enabled in its branch-scoped Preview environment: `PI_A2U_TESTNET_ONLY`, `PI_A2U_ENABLED`, `PI_EARNINGS_PAYOUT_REQUESTS_ENABLED`, and `PI_EARNINGS_PAYOUT_EXECUTION_ENABLED`.
- Testnet unattended execution remains disabled: `PI_EARNINGS_AUTO_EXECUTE=false`.
- Mainnet's `PI_A2U_MAINNET_APPROVED=0`, `PI_A2U_OUTGOING_WALLET_APPROVED=0`, `PI_A2U_ENABLED=0`, `PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0`, `PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0`, and `PI_EARNINGS_AUTO_EXECUTE=false` were confirmed in Production. GHC withdrawals, GHC seller payouts, and Paystack transfers/approval are also disabled.
- The Mainnet Pi network and Mainnet Supabase URL are correct. `GHC_TESTNET_UNLOCK` is `0` and its public counterpart is `false`.

### Plan 1 blockers / operator review

1. The Mainnet Vercel Production project contains a stale `PI_A2U_TESTNET_ONLY=true` entry. It is not in either canonical Mainnet template and the other Mainnet payout gates remain off. Treat it as configuration drift; remove it only through a separately approved Vercel configuration change and redeploy/verify afterward.
2. The canonical Mainnet Vercel project `greenhaven` currently reports its latest Production deployment as `ERROR`. The auxiliary `greenhaven-rfim` project has zero environment variables and its latest Production deployment is also `ERROR`; its intended role must be confirmed rather than treated as a working environment.
3. The latest `greenhaven-testnet` deployment is `READY`, but its source branch is `fix/main-withdrawal-gate-regression-2026-12-12`, not `testnet`. Its Preview variables are scoped to the `testnet` branch, so this deployment is not accepted as proof of a correctly configured Testnet deployment. No Vercel deployment was found for the base `testnet` commit `7b95924c14045b983a44a9295a8decb754d26061`.
4. Testnet has the private `gh-media` Storage bucket. Mainnet currently has no `gh-media` bucket. Mainnet also lacks `public.gh_pi_wallet_authorizations`, `public.gh_pi_wallet_authorization_get`, and `public.gh_financial_release_stale_holds`, while those wallet-authorization objects/RPCs are present in Testnet. The Mainnet withdrawal and stale-hold route guards must continue to short-circuit before these RPCs while Mainnet execution is disabled. Mainnet media and wallet-authorization feature acceptance remains blocked until separately reviewed schema/storage work is approved and verified.
5. The canonical Mainnet environment templates remain byte-identical, but template parity does not override live Vercel drift or missing live database/storage objects.

## Plan 2 — Migration and database compatibility

### Live history snapshot

| Evidence | Testnet | Mainnet |
|---|---:|---:|
| Live migration history rows | 268 | 127 |
| Current source migration files | 277 | 277 |
| Public base tables observed | 180 | 104 |
| PostgreSQL major | 17 | 17 |

RUN679 Mainnet policy/index cleanup is **confirmed present** in the live Mainnet history as version `20261211215020`, name `run679_mainnet_policy_index_cleanup`. Its source comment says it was applied on 2026-12-11 and must not be replayed. The earlier RUN695 statement that this application was unverified is superseded by this live check.

### Mapping status and limitations

A read-only filename/version/name comparison is useful for triage but is not a cryptographic or semantic migration reconciliation. It found:

- Testnet: 11 current source files do not have a direct live-history name/version mapping; one remote record (`20261203024545 / run572_feed_view_count_hydration`) does not have a direct current-source mapping. Several remote names are generated migration IDs or renamed/composite records.
- Mainnet: the history includes numerous RUN672 and other generated/composite reconciliation records. A direct source filename/version comparison is insufficient to establish a one-to-one mapping; many source filenames do not appear literally in the remote history, and many remote records have no literal source filename. Do not interpret these as 217 proven pending migrations or 68 proven unknown migrations.
- Supabase migration history does not provide the source SQL SHA-256 needed to prove that every remote application used the current source bytes. The live history and the repository source inventory therefore remain only partially reconciled.

The eleven Testnet source files without a direct live-history mapping are:

1. `20261129120001_run520_payout_failure_auto_refund.sql`
2. `20261203090001_gh_post_feed_view_counts.sql`
3. `20261207130000_run644_community_governance_lifecycle.sql`
4. `20261207170000_run648_marketplace_seller_relationships.sql`
5. `20261207180000_run649_verified_marketplace_reviews.sql`
6. `20261207190000_run650_marketplace_offers_returns_storefront.sql`
7. `20261207210000_run655_atomic_social_domain_outbox_producers.sql`
8. `20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql`
9. `20261211030857_gh_auth_control_plane_durable.sql` (Mainnet-only; must not be applied to Testnet)
10. `20261211164113_gh_auth_control_plane_schema_alignment.sql` (Mainnet-only; must not be applied to Testnet)
11. `20261211220000_run684_mainnet_atomic_pi_marketplace.sql` (Mainnet-only; must not be applied to Testnet)

The RUN644/RUN648/RUN649/RUN650/RUN655/RUN656 group remains held for target-specific dependency, PostgreSQL 17, ACL/RLS and concurrency rehearsal. RUN684 remains Mainnet-only and absent from the observed Mainnet history; it is not a Testnet migration. The remote RUN572 name needs explicit alias/effect confirmation against the current `gh_post_feed_view_counts` source before marking it reconciled.

### Plan 2 disposition

- Do not run `supabase db push`.
- Do not repair, delete, rename, or hand-edit remote migration history.
- Do not replay RUN679 or any generated/renamed/composite migration based only on source filename.
- Reconcile each environment independently using the complete ordered history, source SQL hashes, migration execution records, schema/object effects, and backup/restore evidence.
- Rehearse each candidate on disposable PostgreSQL 17 from both a clean bootstrap and the closest known target schema; require explicit environment-specific approval before any application.

## Plan 3 — Full verification

### Confirmed CI on the current `testnet` base commit

GitHub Actions CI run `48951651829` for commit `7b95924c14045b983a44a9295a8decb754d26061` completed successfully on 2026-12-12. The workflow pins exact Node.js `24.15.0` and completed:

- dependency installation and lock integrity;
- full static verification suite;
- database RLS coverage;
- security-definer ACL checks;
- TypeScript typecheck;
- ESLint;
- production safety scan;
- Next.js production build.

The separate Dependency Security Audit workflow run `48951651815` also completed successfully on the same commit. This is strong evidence for the base commit, not proof that the local RUN696 candidate has passed CI.

### Targeted candidate checks executed in this work session

- RUN683 Mainnet isolation: 16/16.
- RUN684 Mainnet boundary/product contract: 28/28.
- RUN694 Mainnet payout isolation: 16/16.
- RUN689 shared release parity: 19/19.
- RUN690 Testnet release readiness: 42/42.
- RUN679 dependency-remediation contract: 13/13.
- Migration source manifest: 277/277 synchronized.
- RUN695 route-handler runtime regression: passed for withdrawable GET, wallet authorization GET/POST/DELETE, identity GET and stale-hold GET/POST; forbidden RPC/network calls remained zero.
- RUN696 Plans 1–4 evidence contract: 13/13; RUN301 release-integrity contract: 20/20; documentation hygiene: PASS; secret-pattern scan: zero findings across 3,653 text files.

### Not yet verified on RUN696

The local execution container has Node `22.16.0` and no installed project `node_modules`; it does not have the required Node `24.15.0` runtime. The complete Node 24.15.0 install, full prebuild/static suite, dependency-backed typecheck, lint, fresh online npm audit, production build, and Vercel Preview deployment have not been run against the RUN696 modified file set. A local `npm run verify:static` attempt under Node 22.16.0 progressed through many suites but exceeded the 300-second execution limit; it did not produce a terminal summary, so it is not counted as a pass. They must be rerun on the exact RUN696 commit/archive before calling this candidate fully verified. The successful CI run above belongs to the unmodified base commit.

## Plan 4 — Release packaging and handoff

This candidate includes:

- synchronized package, lockfile, app release, shared release parity and Mainnet release-contract version `0.338.276`;
- a current Plans 1–4 reconciliation report and updated source-of-truth/index references;
- a machine-checkable Plan 1–4 release evidence contract registered in static verification and prebuild;
- a generated source manifest and SHA-256 checksum list for the delivered project archive;
- explicit GitHub Desktop handoff instructions and release blockers.

The archive is a review candidate, not a signed production release. The source base is the exact `testnet` commit listed above plus the local RUN695/RUN696 candidate changes. No GitHub commit, branch push, PR, merge, or deployment was created by this work. The candidate must be imported/reviewed locally, run through Node 24.15.0 CI, and then pushed by the user through GitHub Desktop if accepted.

## Final acceptance matrix

| Plan | Result | Remaining acceptance |
|---|---|---|
| 1 — Environment and financial isolation | Partial; separation and fail-closed gates confirmed | Remove stale Mainnet Testnet-only variable after approval; classify auxiliary Vercel project; repair Mainnet deployment; provision/review Mainnet media and wallet-authorization dependencies |
| 2 — Migration/database compatibility | Partial; live histories captured, not fully mapped | Resolve every source/remote alias and SQL effect; verify checksums/dependencies; disposable PG17 rehearsal; no blind apply |
| 3 — Full verification | Base commit passed full Node 24.15.0 CI; candidate targeted checks passed | Run full CI on exact RUN696 candidate commit |
| 4 — Release packaging | Candidate archive, manifest and checksums prepared | Exact candidate CI, Vercel Testnet deployment/health, browser/device/Pi Browser acceptance, then user-controlled GitHub Desktop handoff |

**Mainnet approval:** NOT APPROVED.  
**Mainnet payouts / wallet execution:** DISABLED.  
**Database migration application:** NOT AUTHORIZED.  
**Release status:** REVIEW CANDIDATE — NOT PRODUCTION READY.
