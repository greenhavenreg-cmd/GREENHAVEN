# GREENHAVEN upgrade worklog — 0.338.280 / RUN700

- Parent: RUN699 / 0.338.279.
- Scope: implement the current six-plan register, integrate the carried-forward Plan 2 patch into the candidate record, refresh read-only environment/database evidence, and harden source-level release controls.
- Added `config/release-plan-definitions.json` with all six current plan scopes and acceptance criteria.
- Updated `config/release-plan-status.json`: Plan 2 is closed for candidate-source integration; Plans 1, 3, 4 and 5 remain open; Plan 6 packaging remains held.
- Synchronized package, lockfile, app release identity, parity, Mainnet contract and verified manifest to 0.338.280 / RUN700.
- Added RUN700 source reconciliation checker and regression to static verification and prebuild.
- Added a read-only migration-history reconciler with strict exact/explicit alias matching, project-reference validation, duplicate detection, composite-name rejection and Testnet Mainnet-only migration rejection. Added a policy record for Mainnet RUN679, whose SQL source is missing from the current source inventory; it is marked SOURCE_SQL_MISSING_DO_NOT_REPLAY.
- Strengthened production environment purity guard to reject any active Mainnet A2U, wallet approval, payout, GHC withdrawal/seller payout, Paystack transfer or unattended execution flag; added negative regression cases.
- Read-only live evidence and unresolved blockers are documented in `docs/releases/RUN700-PLANS1-6-CONTINUATION-2026-12-12.md`.
- Local environment: Node 22.16.0; no `node_modules`. Exact Node 24.15.0 CI, dependency-backed typecheck, lint, safety scan, online audit, production build and browser/Pi Browser acceptance remain outstanding.
- No migrations, schema/storage changes, Vercel environment changes, deployments, financial operations, GitHub pushes or merges.
- Mainnet remains NOT APPROVED. No final release ZIP is created while Plans 1–5 are open.

## Verification executed

- RUN700 source reconciliation 15/15; RUN700 plan/release gate regression 13/13; RUN700 migration reconciler regression 13/13.
- RUN699 inherited gate regression 14/14; RUN696 evidence 17/17; RUN697 purity regression 22/22; RUN698 contract 14/14 and regression 12/12.
- RUN695 route-level Mainnet RPC isolation 6/6; RUN683 16/16; RUN684 28/28; RUN694 16/16 plus 6 runtime assertions; RUN689 19/19; RUN690 42/42.
- Documentation hygiene and dependency lock integrity passed; project truth 11/11.
- Prebuild dry-run discovered 654 checks; no full prebuild claim. Package command correctly exited 2 and created no archive while prerequisites remain open.
- Mainnet latest deployment build log showed the prebuild withdrawal-single-entrypoint assertion failing on the deployed Main branch commit; the same source checker passes 6/6 on local RUN700. This does not certify the remote Mainnet branch.
