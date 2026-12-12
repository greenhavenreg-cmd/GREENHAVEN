# RUN697 — Plans 1–4 continuation and production environment purity

**Candidate:** `gh-connect@0.338.277`  
**Parent archive:** RUN696 / `0.338.276`  
**Parent archive SHA-256:** `28ea0eede32e17cba7f266986ffeacee6643d77045cfe9812dfa293b4742313e`  
**Repository target:** `greenhavenreg-cmd/GREENHAVEN`, branch `testnet`  
**Status:** Local review candidate; not pushed, merged, deployed, or production-approved.

## Summary

RUN697 continues the four-plan programme from the exact user-supplied RUN696 archive. It adds a production environment-purity build gate and executable regression matrix, corrects the Mainnet migration-history count in the release contract, and removes unsupported numeric claims about source-to-history mapping. It does not resolve the live Vercel or Supabase blockers; it makes one class of unsafe production configuration fail the build before deployment.

## Plan 1 — Environment and financial isolation

### RUN697 implementation

- `scripts/check-run697-production-env-purity.mjs` runs as part of both `verify:static` and `prebuild:checks`.
- On a production target (`VERCEL_ENV=production`, `GHC_ENV=production`, or explicit `GHC_DEPLOYMENT_PROFILE=mainnet`), it rejects active Testnet-only A2U flags, Testnet wallet unlock flags, Testnet Pi network selection, and Pi sandbox configuration.
- `scripts/test-run697-production-env-purity.mjs` exercises clean Mainnet, contaminated Mainnet, Testnet Preview, and local development cases. The stale `PI_A2U_TESTNET_ONLY=true` condition recorded in RUN696 is a negative test case.
- The guard does not read secrets, mutate Vercel configuration, access databases, or execute financial operations.

### Remaining live acceptance blockers inherited from RUN696

1. Remove the stale Testnet-only Production variable from the Mainnet Vercel project through an explicitly approved operator change, then redeploy and verify the effective environment. The new build gate is a preventative control, not a substitute for correcting the live setting.
2. Repair and verify the Mainnet Production deployment.
3. Confirm the intended role of the auxiliary `greenhaven-rfim` Vercel project.
4. Align the Testnet Preview deployment to the `testnet` branch and verify that branch-scoped Preview variables are actually applied.
5. Review and provision Mainnet media storage and wallet-authorization schema/RPC dependencies only through separately approved migration and storage work. Mainnet payout and wallet routes must continue to fail closed while those prerequisites are absent.

The RUN695 four-flag Testnet A2U request/execution gate remains Testnet-only. Mainnet approvals and execution remain disabled. Automatic execution remains disabled.

## Plan 2 — Migration and database compatibility

- Mainnet migration history observation is corrected to **127 rows** in `config/mainnet-release-contract.json`, matching RUN696's live snapshot.
- The release contract no longer reports `2 mapped / 124 unmatched` as authoritative mapping totals. Those numbers were derived from a literal name/version comparison and do not prove semantic source mapping. Both values are now null/unestablished, and the disposition explicitly blocks Mainnet migration release until full source SQL and effect reconciliation is complete.
- Testnet and Mainnet histories remain independent. RUN679 (`20261211215020`) is confirmed applied on Mainnet and must not be replayed. RUN684 remains Mainnet-only and held.
- No `db push`, migration repair, history edit, or migration application was performed. Disposable PostgreSQL 17 bootstrap/upgrade rehearsals and checksum/dependency/effect reconciliation remain required.

## Plan 3 — Full verification

### Executed in this work session

- RUN697 production environment purity regression: **11/11**.
- RUN697 production environment purity checker: **PASS** for local/non-production target.
- RUN696 Plans 1–4 evidence contract: **17/17**, including complete per-file SHA-256 manifest verification.
- RUN683 Mainnet isolation: **16/16**.
- RUN684 Mainnet boundary: **28/28**.
- RUN694 Mainnet payout isolation: **16/16**.
- RUN689 shared release parity: **19/19**.
- RUN690 Testnet release readiness: **42/42**.
- RUN679 dependency remediation contract: **13/13**.
- Migration source manifest: **277/277**.

### Not claimed as complete

The available local runtime is Node `22.16.0`; this repository requires Node `24.15.x`. Therefore the modified RUN697 candidate has not completed the full Node 24.15.x install, prebuild/static suite, dependency-backed TypeScript check, ESLint, online npm audit, production build, or Vercel Preview deployment. Base-commit CI evidence from RUN696 does not certify this modified candidate. The exact RUN697 commit must pass CI before release acceptance.

## Plan 4 — Release packaging

- Package, lockfile, in-app release identity, shared release parity, and Mainnet release contract are synchronized to `0.338.277` / RUN697.
- Added a RUN697 worklog and release report, updated current source references, regenerated the 3,675-file source manifest and checksum list, and verified every file hash through the release evidence checker.
- The archive remains a review candidate and is not a signed production release.

## Acceptance matrix

| Plan | RUN697 disposition | Remaining acceptance |
|---|---|---|
| 1 — Environment and financial isolation | Improved: production build now rejects active Testnet-only config | Correct live Vercel drift, repair Mainnet deployment, align Testnet Preview branch, approve/review missing Mainnet dependencies |
| 2 — Migration/database compatibility | Corrected misleading mapping totals; retained independent history evidence and holds | Full SQL/hash/effect reconciliation and disposable PostgreSQL 17 rehearsals |
| 3 — Full verification | Targeted checks passed | Full Node 24.15.x CI and exact-candidate build/typecheck/lint/security checks |
| 4 — Release packaging | Versioned worklog/report, manifests and checksums regenerated | Exact-candidate CI and Testnet deployment/browser/Pi Browser acceptance before handoff |

**Mainnet approval:** NOT APPROVED.  
**Mainnet payouts/wallet execution:** DISABLED.  
**Database migrations:** NOT APPLIED.  
**Vercel configuration changes/deployments:** NOT PERFORMED.  
**GitHub push/merge:** NOT PERFORMED.  
**Release status:** REVIEW CANDIDATE — NOT PRODUCTION READY.
