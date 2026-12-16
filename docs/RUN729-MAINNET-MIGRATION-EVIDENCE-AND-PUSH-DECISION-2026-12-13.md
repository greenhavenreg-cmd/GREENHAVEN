# RUN729 — Mainnet migration evidence reconciliation and push decision

**Candidate:** GreenHaven `0.338.283`, based on RUN728 / RUN725 source.
**Canonical Testnet:** `jhlsjnmfpakvibuuoygx`
**Canonical Mainnet:** `zvxymzwahfafeuyxvpzz`
**Date:** 2026-12-13
**Execution boundary:** Read-only live inspection; local documentation/metadata correction only. No live database writes, migrations, GitHub pushes, or deployments.

## Decision

**Mainnet migration reconciliation is NOT complete. Do not push this candidate directly to the production `main` branch or deploy it to Vercel Production yet.**

The live Mainnet ledger contains 127 rows (first `20261210063512`, latest `20261211215020`, `run679_mainnet_policy_index_cleanup`). I calculated SHA-256 over the exact stored deployed statement text for all rows and compared normalized SQL text against all 279 migration SQL files in the current source tree. Results:

- Byte-exact source SHA-256 matches: **0**.
- Normalized SQL-text candidates: **7**. All seven have different raw SHA-256 values from the current source file, so none qualifies as exact source identity.
- Rows with no normalized source candidate: **120**.
- Rows still unresolved for exact source/commit/effect provenance: **127**.

The normalized comparison strips SQL `--` comments and collapses whitespace. It is only a screening aid, not a SQL parser, cryptographic identity proof, or semantic equivalence proof.

## Seven normalized candidates (not mappings)

| Live version | Candidate source | Source SHA-256 | Deployed SQL SHA-256 |
|---|---|---|---|
| `20261210063603` | `20261022010019_gh_pi_identities.sql` | `eb8a55adf6e2a77f75fff1522075746805bee143183e4f7a2bb310369fc59e5a` | `65455d9992f01f65975f75a37e60ede57ef4053c61c471e1be5037ccf57f6f95` |
| `20261210063605` | `20261022010020_gh_sessions.sql` | `cca30772144554bb22560b780c0f50f769401d3e4ca146128e34670700f9edaf` | `4bf32fbb97e03d8d809edd7bcd2177cecec14c9db03aadb776bfba393fd30db3` |
| `20261210063606` | `20261022010021_gh_step_ups.sql` | `0394e5db94d8068405c3f6b155a27395eb1566f125f4ab658ab47839864694ab` | `b0eabb88ca17453e6145e32a2f151b1fda3a86681c0df4b31fe879363cbaaab0` |
| `20261210063607` | `20261022010022_gh_webauthn_credentials.sql` | `dc1f4a165a64f6cb10a8c55ec9c0d7d83ddbd869b9591cd585de080d3adde337` | `722e79f5df86c38cd3f3810f4117f76869561893ee8181e0f25c64cc1bae7abe` |
| `20261210063610` | `20261123145603_gh_identity_session_service_role_grants.sql` | `57858ee1e8ff7b4674321f26260b874530d25a1c337095bc724f51c09304e9b0` | `f39180437eaf4feb122adb3f4569e8ec3462310a604e237260eb853f1dbc1ef6` |
| `20261210063704` | `20261022010031_ghc_ledger_rpc_acl.sql` | `d5254632eecdecda6a8fbf0c90088331ffa7c126b9881f7f6a59c82ebd05e1e9` | `2c6ee5a5a70625e56306b92006a40943410e7ff38811abcf69ca2ad3ae486c75` |
| `20261210071820` | `20261022130001_marketplace_commerce_v2.sql` | `73bf90149a8b5c93851c8354c7c5d6177073e046f9ecba1317c09397eb8e5a1f` | `c979d9f8d1dc1e4254a35b62d01c281c778b8d1241452d46bd2df25d667bc681` |

These seven are explicitly recorded as `CANDIDATE_ONLY_RAW_SHA256_MISMATCH`; do not add them as verified aliases or replay them.

## Release metadata corrected

The duplicate Mainnet release contract is now aligned to product version `0.338.283` / release train RUN700. The migration status remains blocked and records zero byte-exact source matches, seven normalized candidates, and 120 additional rows without a normalized candidate. This is a metadata correction, not a release approval.

The current Mainnet-only RUN684 migration remains `HOLD_FOR_DISPOSABLE_PG17_REHEARSAL`; RUN679 source SQL remains missing from the source tree and non-replayable. Mainnet migration application remains disabled.

## Held Testnet migrations

The six held migrations (RUN644, RUN648, RUN649, RUN650, RUN655, RUN656) pass their static source checkers: 30/30, 39/39, 38/38, 67/67, 48/48 and 36/36 respectively. The aggregate readiness script reports 6/6 source inspections but explicitly states PostgreSQL integration/clean-database rehearsal is still required. The RUN655 and RUN656 concurrency harnesses require a disposable PostgreSQL database, `psql` and `pgbench`. None is available in this workspace, so concurrency, rollback, clean-install and PG17 execution remain unverified. Do not apply the six migrations to live Testnet.

## Current source verification

- RUN644: 30/30 static checks.
- RUN648: 39/39 static checks.
- RUN649: 38/38 static checks.
- RUN650: 67/67 static checks.
- RUN655: 48/48 static checks.
- RUN656: 36/36 static checks.
- RUN728 authoritative RPC recovery contract: 9/9 static checks.
- Mainnet release gate: remains blocked.
- Node runtime: local Node `22.16.0`; project requires `^24.15.0`.
- No Docker/Podman/PostgreSQL server or `psql`/`pgbench` binaries available for disposable PG17 rehearsal.
- Full `verify:static`, typecheck, lint and production build under the required Node 24 runtime remain outstanding.

## GitHub `main` decision

The old `main` comparison identified 34 commits unique to old `main` (84 added, 213 modified, 3 removed paths). All 75 feature-bearing additions checked are present in the current candidate. No wholesale cherry-pick is justified. The removed membership route remains intentionally unrecovered pending security review.

**Push decision: NO-GO for production `main`.** The safe next route is a dedicated release-candidate branch or the established Testnet branch, with Testnet-only Vercel Preview deployment and no production environment variables or Mainnet Supabase credentials. Production `main` remains protected until exact migration provenance, disposable PG17 acceptance, full Node 24 checks, and Testnet end-to-end acceptance pass.

## No external changes

No live database changes, migrations, GitHub branch changes, pull requests, Vercel deployments, secrets, or environment bindings were changed.
