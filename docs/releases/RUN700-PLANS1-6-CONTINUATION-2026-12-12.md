# RUN700 — Six-plan implementation continuation

**Candidate:** `gh-connect@0.338.282`  
**Parent:** RUN699 / `0.338.279`  
**Repository target:** `greenhavenreg-cmd/GREENHAVEN`, branch `testnet`  
**Status:** Local review candidate; Plan 2 integrated into the candidate; Plans 1, 3, 4 and 5 remain open; Plan 6 packaging is implemented but held.

## Authoritative plan definitions

1. **Project truth and release control** — reconcile package, lockfile, app release identity, parity, manifests and documentation; pin Node 24.15.0; ensure deterministic install; inventory environments, routes, flags, dependencies and CI; document and rehearse rollback.
2. **Existing patch integration** — integrate the existing Testnet A2U four-flag patch, preserve consent/PIN/wallet authorization/provider/settlement controls, and prove blocked Mainnet routes make no forbidden financial RPC/network calls.
3. **Environment and financial isolation** — independently verify Testnet and Mainnet Vercel/Supabase separation, branch-scoped settings, production purity, financial controls and required storage/schema dependencies.
4. **Migration and database compatibility** — reconcile every source migration against each environment's history, including aliases, SQL content, checksums, ordering, dependencies and effects; rehearse on disposable PostgreSQL 17 databases.
5. **Full verification** — run exact-candidate Node 24.15.0 CI, install, static suite, RLS/ACL, typecheck, lint, security scan, online audit, production build, Testnet deployment and browser/Pi Browser acceptance.
6. **Release packaging** — produce a clean ZIP, source manifest and SHA-256 checksums only after Plans 1–5 close with verifiable evidence.

The machine-readable scope and acceptance criteria are in `config/release-plan-definitions.json`. The current evidence and blockers are in `config/release-plan-status.json`.

## Implementation disposition

### Plan 1 — Project truth and release control

- Advanced the candidate to `0.338.282` / RUN700 and synchronized `package.json`, `package-lock.json`, `lib/app-release.ts`, `config/release-parity.json`, `config/mainnet-release-contract.json`, and `VERIFIED_MANIFEST.txt`.
- Confirmed `.nvmrc` and GitHub Actions CI/security workflows pin exact Node `24.15.0`; CI uses read-only `contents: read`, `persist-credentials: false`, and `npm ci --legacy-peer-deps`.
- Added a machine-readable six-plan definition and a RUN700 source reconciliation checker/regression to static verification and prebuild.
- Still open: exact-candidate CI, full supported-runtime checks, production build, fresh online audit, and a reviewed/rehearsed rollback.

### Plan 2 — Existing patch integration

- The existing patch is integrated into this candidate through the carried-forward RUN695 implementation: Testnet four-flag A2U request/execution gate, Mainnet template exclusion, and route-level Mainnet RPC non-invocation regression.
- The route regression remains wired into `verify:static` and `prebuild:checks`; the Testnet automatic execution flag remains false.
- Plan 2 is marked CLOSED for source-candidate integration only. This does not mean the patch was pushed to GitHub, deployed, or accepted by exact-candidate CI.

### Plan 3 — Environment and financial isolation

Read-only connected-service evidence collected for this continuation:

- Testnet Supabase `jhlsjnmfpakvibuuoygx` and Mainnet Supabase `zvxymzwahfafeuyxvpzz` both report `ACTIVE_HEALTHY`, PostgreSQL `17.12`.
- Testnet Vercel project `greenhaven-testnet` has 55 environment-variable entries scoped to Preview branch `testnet`. Mainnet `greenhaven` has 62 entries scoped to Production. Values were not decrypted.
- Mainnet Production still contains the stale `PI_A2U_TESTNET_ONLY` key. Earlier RUN696 evidence recorded it as enabled; this continuation reconfirmed key presence without decrypting values. It must be removed only through an explicitly approved operator change, followed by redeploy and effective-environment verification.
- Latest deployment returned for Testnet branch `testnet` is CANCELED. Latest Mainnet Production deployment is ERROR; an earlier READY deployment is not proof of current health.
- Source production-purity checks now reject active Testnet-only unlock/sandbox configuration and any Mainnet A2U, wallet-approval, payout, GHC withdrawal/seller-payout, Paystack transfer or unattended-execution switch. Mainnet payout and wallet execution remain fail-closed.
- Mainnet catalog/storage inspection confirms the absence of `gh-media`, `public.gh_pi_wallet_authorizations`, `public.gh_pi_wallet_authorization_get(text)`, and `public.gh_financial_release_stale_holds(integer,boolean,integer)`. The corresponding Testnet bucket/table/functions exist.
- Supabase security/performance/health issue checks returned no warning-or-higher findings for either project; this does not replace object-level compatibility or application acceptance.

Plan 3 remains open. No Vercel variable was changed, no deployment was triggered, and no Mainnet schema/storage object was provisioned.

### Plan 4 — Migration and database compatibility

- Fresh read-only migration snapshots: Testnet **270** rows; Mainnet **127** rows; no duplicate version keys were returned.
- Mainnet history contains RUN679 at remote version `20261211215020`; do not replay it. The current source inventory and connected GitHub `main` path lookup do not contain `20261211215020_run679_mainnet_policy_index_cleanup.sql`. Its exact SQL source and checksum remain missing; the reconciliation policy explicitly records this as `SOURCE_SQL_MISSING_DO_NOT_REPLAY`.
- Source inventory remains **279** SQL files. Testnet and Mainnet histories are separate and must not be combined into one assumed apply list.
- Mainnet missing storage/schema dependencies are recorded under Plan 3 and are also a migration compatibility blocker.
- Added `npm run migrations:reconcile:live`, a read-only migration reconciliation engine and regression suite. Supply exported snapshots with `{ environment, projectRef, migrations: [{ version, name }] }` using `--testnet path --mainnet path`. It maps only exact filenames, exact timestamp-prefix aliases or explicitly reviewed aliases; it rejects unknown remote records, duplicate versions, ambiguous/composite names, wrong project refs and Mainnet-only migrations found in Testnet. It reports pending source migrations separately and never applies SQL.
- Full source-to-history SQL/checksum/alias/dependency/effect reconciliation and disposable PostgreSQL 17 bootstrap/upgrade/rollback/concurrency rehearsals remain outstanding. RUN684 Mainnet-only SQL remains held for rehearsal and must not be silently applied or promoted to Testnet.
- No migration, history repair, `db push`, or database mutation was performed.

### Plan 5 — Full verification

- Added RUN700 source reconciliation and regression checks to both static verification and prebuild.
- RUN698 Plan 5 contract and regression are carried forward.
- The local workspace still runs Node `22.16.0` and has no `node_modules`; therefore exact RUN700 Node `24.15.0` CI, full static suite, dependency-backed TypeScript, ESLint, production safety scan, online npm audit, Next.js build and browser/device/Pi Browser acceptance are not claimed.

### Plan 6 — Release packaging

- The RUN699 fail-closed package gate and clean ZIP/manifest/checksum packager are carried forward.
- Gate now requires Plans 1–5 CLOSED with evidence, no blockers, Mainnet `NOT_APPROVED`, and no migration/deployment/push/merge claims.
- The current register intentionally blocks packaging. No final RUN700 ZIP was created.

## Verification in this continuation

Executed on the RUN700 local source candidate:

- RUN700 source reconciliation: **15/15**.
- RUN700 plan/release-gate regression: **13/13**.
- RUN700 migration reconciler regression: **13/13**.
- RUN699 inherited release-gate regression: **14/14**; current state correctly blocked.
- RUN696 Plans 1–4 evidence contract: **17/17**.
- RUN697 production environment purity: **22/22**.
- RUN698 Plan 5 CI contract: **14/14**; regression **12/12**.
- RUN695 Mainnet route-level RPC non-invocation: **6/6**.
- RUN683 Mainnet isolation: **16/16**; RUN684 Mainnet boundary: **28/28**; RUN694 Mainnet payout isolation: **16/16** and deployment posture runtime: **6 assertions**.
- RUN689 shared release parity: **19/19**; RUN690 Testnet readiness: **42/42**.
- Documentation hygiene: PASS; dependency lock integrity: PASS; project truth: **11 checks passed**.
- Prebuild inventory: **654 checks discovered in dry-run only**; this is not a full prebuild execution.
- `npm run package:release` exited **2** as designed and created no `release-artifacts` directory because Plans 1, 3, 4 and 5 remain open.

## Explicit non-actions

No GitHub push, branch mutation, PR merge, Vercel environment mutation, Vercel deployment, Supabase migration, schema/storage mutation, wallet authorization, payout, payment or Mainnet promotion was performed. Mainnet remains **NOT APPROVED**.

## Handoff disposition

RUN700 is a local Testnet-first source candidate, not a production release. Plan 2 is integrated into the candidate. Plans 1, 3, 4 and 5 remain open; Plan 6 must remain held. The final archive is intentionally withheld until all five prerequisites close with exact-candidate evidence.
