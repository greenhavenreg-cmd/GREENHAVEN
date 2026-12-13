# GREENHAVEN upgrade worklog — 0.338.283 / RUN700 + RUN725 audit remediation

**Source archive:** `GREENHAVEN-0.338.283-RUN725-VISUAL-EXPERIENCE-IMPLEMENTATION-2026-12-13.zip`  
**Disposition:** Local source candidate only. No Supabase migration, project reactivation, Vercel setting, deployment, GitHub push or merge was performed.

## Scope

This candidate carries forward the RUN700 six-plan release controls and the RUN725 visual-experience implementation. It reconciles the active product version and hardens the dual Testnet/Mainnet source checks. It carries forward the RUN692 wallet-upgrades scope and preserves financial authorization and execution controls, including the server-side `createPiEarningsPayoutRequest` boundary; no payout, withdrawal, Pi, GHC or Mainnet execution safeguard was relaxed.

## Implemented

- Synchronized package, lockfile, in-app release identity, release parity, Mainnet release contract, current project truth, source-of-truth, README and verified manifest to `0.338.283`.
- Corrected the RUN700 release reconciliation check to validate the current semantic package version rather than hard-coding the superseded `0.338.282` patch version.
- Added `check-run725-dual-environment-integrity.mjs` and wired it into static and prebuild verification. It checks Testnet/Mainnet Pi network and sandbox separation, distinct canonical Supabase refs, matching Mainnet URLs, payout rail defaults, migration workflow read-only boundaries and Mainnet-only migration exclusion.
- Corrected the RUN585 architecture import scanner so it does not interpret string literals passed to file-reading helpers as import declarations. Regenerated the machine report: 2,298 source files, 4,348 inventoried route entrypoints, 336 API route handlers, 3,992 local import edges, zero unresolved local imports and zero executable import cycles.
- Updated current-facing release documentation and recorded that older live environment/schema observations are historical until reverified against the currently connected project targets.
- Preserved the RUN725 visual layer: two-theme refinements, GH Pulse presentation hooks, wallet/dashboard visual hooks, responsive and accessibility styling.

## Verification completed

- RUN725 dual-environment integrity: 16/16.
- RUN700 release reconciliation: 22/22.
- RUN690 Testnet release readiness: 42/42.
- RUN585 architecture gate: 17/17; unresolved local imports: 0; executable import cycles: 0.
- RUN578 Phase 1 foundation: 20/20.
- RUN638 productivity team platform: 57/57.
- RUN683 Mainnet isolation: 16/16.
- RUN684 Mainnet boundary: 28/28.
- RUN694 Mainnet payout isolation: 16/16.
- RUN697 production environment purity: 22/22.
- RUN332 audit remediation: 16/16.
- Existing RUN723 service visual contract and RUN725 visual implementation contract remain included in the static/prebuild suites.

## Environment evidence and blockers

- Connected Supabase inventory currently exposes `tpckwgdsjlkzscjlxiwe` (display name GH Connect Testnet Supabase) and `rrrtjowuldcpbjobbpic` (display name GH Connect Mainnet Supabase); both report `INACTIVE`.
- Source migration policy instead names Testnet `jhlsjnmfpakvibuuoygx` and Mainnet `zvxymzwahfafeuyxvpzz`. The latter is explicitly identified in historical source documentation as the current Mainnet target, with `rrrt...` superseded. The connector inventory therefore cannot be treated as proof that the canonical projects are connected. Do not reactivate or repoint either project without explicit target confirmation.
- Vercel's connected Preview project is linked to `euclidaboGH/GH-CONNECT`, while the source build context names `greenhavenreg-cmd/GREENHAVEN` as canonical. Repository and deployment linkage must be reconciled before deployment.
- Two live-route RPC source gaps remain explicitly tracked: `gh_call_incoming_for_user` and `gh_discovery_candidates` have no canonical migration or held SQL proposal source in this archive. Recover exact definitions from the authoritative active project/repository; do not invent or replay SQL.
- The source static suite was advanced through multiple previously failing checks, but the full suite has not completed successfully end-to-end in this environment. It next stopped because `docs/UPGRADE-WORKLOG-0.338.283.md` was absent; this worklog resolves that missing artifact, and a fresh full-suite run remains required.
- Local runtime is Node 22.16.0; repository requires Node 24.15.0. `node_modules` is absent. Full Node 24.15.0 install, typecheck, lint, production build, authenticated browser checks and PostgreSQL 17 integration/concurrency tests remain unverified.
- Supabase live migration history, schema, RLS, grants, storage and extensions cannot be inspected while the connected projects are inactive and mismatched. No migrations were applied.

## Release decision

RUN725 remains a source candidate and source-review candidate, not an approved Testnet or Mainnet release. This candidate does not certify Node 24 behaviour, a PostgreSQL 17 rehearsal, or the full production build. Mainnet stays `NOT_APPROVED`. Resolve the GitHub/Vercel/Supabase target bindings, complete the exact-candidate Node 24.15.0 CI and runtime/browser/database acceptance, and close release Plans 1–5 before packaging or deployment. No live mutation, deployment, push or merge is claimed.
