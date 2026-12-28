# GreenHaven dual-environment source reconciliation

**Bundle date:** 17 December 2026  
**Project version preserved:** `0.338.285`  
**Source inputs:** the current GitHub-ready dual-environment project archive and the supplied dual database migration package.

## Canonical deployment inventory

The current Supabase deployment layout now has an exact source manifest across both environment directories:

- `supabase/migrations/`: 288 Testnet SQL files.
- `supabase/migrations-mainnet/`: 11 isolated Mainnet-only SQL files.
- Combined canonical SQL inventory: 299 files.
- Root `MIGRATION-SOURCE-MANIFEST.csv`, `VERIFIED_MANIFEST.txt`, `docs/MIGRATION_CHECKLIST.md` and `supabase/TESTNET_APPLY_ORDER.md` were regenerated from the current source layout.
- The migration classification generator and Mainnet release-gate assertions now recognize all 11 Mainnet-only migrations and all 12 Testnet-only migrations.

## Complete archival tracks

- Testnet: 288 files = 276 shared + 12 Testnet-only.
- Mainnet: 287 files = 276 shared + 11 Mainnet-only.
- All 276 shared files were verified byte-identical between the two tracks.
- Both per-environment manifests and SHA-256 inventories exactly match their respective directory contents.
- The Mainnet review overlay contains exactly 287 candidate files. All 12 Testnet-only files are excluded from that overlay.
- The 8 Mainnet-only migrations missing from the older review overlay were added using the exact applied-source records in the supplied 16 December migration reconciliation snapshot. They are marked `APPLIED_MAINNET_EXACT_SOURCE` and must not be replayed.

## Dated live-history snapshot — 16 December 2026

The supplied migration inventory records:
- Testnet: 279 applied history entries.
- Mainnet: 137 applied history entries.
- Mainnet exact source mappings: 10.
- Mainnet unmatched history rows: 127.
- Seven additional normalized-SQL candidates remain distinct from exact SHA-256 source matches; 120 rows remain unresolved after that candidate review.
- RUN679 remains source-missing and non-replayable.
- RUN684 remains held for disposable PostgreSQL 17 rehearsal and explicit owner approval.

These are dated source observations, not a fresh query of the connected Supabase projects. Refresh live histories and schemas before any deployment decision.

## Static verification performed

| Check | Result |
|---|---:|
| Migration source manifest | PASS — 299/299 |
| Project truth | PASS — 11/11 |
| RUN684 Mainnet boundary and product checks | PASS — 28/28 |
| Mainnet migration release gate | PASS |

The archive ZIP was integrity-tested. Each per-environment manifest and SHA-256 row was checked against the actual SQL file bytes. The 276 shared SQL files were compared byte-for-byte.

## Not performed / release limitations

- No Supabase migrations were applied.
- No remote migration history was repaired, deleted or marked applied.
- No GitHub push or Vercel deployment was made.
- No production release approval was granted.
- Full typecheck, lint and production build were not run: the available runtime is Node `22.16.0`, while the project requires Node `^24.15.0`; dependencies are also not installed in this workspace runtime.
- Disposable PostgreSQL 17 replay, schema-difference classification, Pi Browser/device acceptance and full live Testnet/Mainnet acceptance remain separate release gates.

**Important:** This is a consolidated source and reconciliation bundle. It is not permission to run `supabase db push`, replay archived migrations, promote Mainnet or enable live financial execution.


## Current source-tree refresh — 24 December 2026

A fresh read-only inspection of the current `main` source tree found:

- `supabase/migrations/`: 288 SQL source files (276 shared + 12 Testnet-only).
- `supabase/migrations-mainnet/`: 12 SQL source files classified Mainnet-only.
- Combined source inventory: 300 SQL files.
- Mainnet release projection: 288 candidates (276 shared + 12 Mainnet-only), excluding all 12 Testnet-only migrations.
- The current `config/migration-reconciliation-policy.json` declares 12 Mainnet-only and 12 Testnet-only files; `VERIFIED_MANIFEST.txt` reports 288 canonical, 12 Mainnet-only and 300 combined.

The 11/287/299 counts in the 17 December bundle section above are retained as historical snapshot values, not current counts. The 16 December remote migration-history figures remain dated evidence and have not been refreshed against either live Supabase project. This source-tree refresh does not prove live migration application state and does not authorize applying or repairing any migration.


## Live environment verification — 24 December 2026

Read-only checks against the connected services confirmed:

### Supabase project identity and migration history

- Testnet project `jhlsjnmfpakvibuuoygx` is `ACTIVE_HEALTHY`; its live migration history contains 279 rows.
- Mainnet project `zvxymzwahfafeuyxvpzz` is `ACTIVE_HEALTHY`; its live migration history contains 138 rows.
- Testnet history has the duplicate remote name `run406_server_read_privilege_reconciliation` at versions `20261125075911` and `20261125075936`.
- Mainnet history has the duplicate remote name `run672_mainnet_financial_execution_guards` at versions `20261210084543` and `20261210084646`.
- Mainnet currently has 11 exact source mappings and 127 history rows still unmatched; RUN679 remains a source-missing record. Do not repair, delete, mark applied, replay or bulk-push migrations on either live project until each history row is reconciled to source SQL and effects.

### Live public-schema table inventory

- Testnet: 180 public tables.
- Mainnet: 121 public tables.
- Twelve tables exist on Mainnet but not Testnet: `gh_marketplace_seller_follows`, `gh_marketplace_listing_questions`, `gh_marketplace_reviews`, `gh_marketplace_offers`, `gh_marketplace_storefronts`, `gh_marketplace_return_cases`, `gh_marketplace_checkout_groups`, `gh_media_asset_links`, `gh_messaging_group_create_requests`, `gh_messaging_group_invites`, `gh_messaging_contact_share_requests`, and `gh_creator_scheduled_posts`.
- Sixty-seven tables exist on Testnet but not Mainnet. These include Testnet payout/cashback/A2U and research/evidence tables; each must be classified as shared product capability or deliberately environment-specific before any promotion. They must not be copied wholesale.
- The Testnet apply-order document still holds RUN648, RUN649, RUN650, RUN655 and RUN656 pending migration-history reconciliation and PostgreSQL 17 integration/concurrency review. RUN648–RUN650 create the marketplace seller relationship, verified review, offer, storefront, return-case and checkout-group capabilities; their absence from the live Testnet schema is consistent with those holds.

### Vercel deployment and environment binding

- Mainnet project `greenhaven` (`prj_Pl1B1Ho0ltvqIfC65sHpzRQPDhti`) has a READY Production deployment from branch `main`, commit `1f9329e34eb1fb681894617e7a66dc46c857623e`. Its verified domain is `greenhaven-mauve.vercel.app`; both `SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_URL` point to `zvxymzwahfafeuyxvpzz`.
- Testnet project `greenhaven-testnet` (`prj_16pxyeNEBw7UPbiotf1xGmMnsTU5`) has a READY Preview deployment from branch `testnet`, commit `a8130d10eb1a03662772c878aa495dfe537f519b`. Its verified branch domain is `greenhaven-testnet.vercel.app`; both Supabase URL variables point to `jhlsjnmfpakvibuuoygx`.
- Mainnet Pi network is `mainnet`; Testnet is `testnet`. Mainnet A2U approval, outgoing-wallet approval, A2U, payout requests, payout execution and GHC withdrawals are all disabled. Testnet A2U and payout request/execution flags are also disabled in the inspected Preview environment.

### Supabase advisor status and acceptance

- Both projects reported security, performance and health checks as complete, with no warning-or-higher findings at this read. Informational findings (including RLS-enabled/no-policy server-only tables and unused indexes) remain for intentionality review; do not weaken RLS to clear informational lint.
- No schema, data, migration history, secrets or Vercel settings were changed during this audit. No real Pi Browser two-account acceptance test was performed.

This live snapshot is evidence for reconciliation planning, not authorization to apply migrations or release either environment.


### Column-level drift across common tables

A verbose read-only table inventory found 109 public tables present in both databases. Four of those common tables have different column sets:

- `gh_marketplace_orders`: Mainnet has `negotiated_offer_id`; Testnet does not. The held RUN650 migration adds this offer linkage alongside the missing offer/storefront/return/checkout tables.
- `gh_creator_profiles`: Testnet has `settings`; Mainnet instead has `creator_enabled`, `category`, `website_url` and `payout_status`. Preserve the Testnet settings field and Mainnet payout-status restriction while aligning shared creator-profile fields.
- `gh_tip_intents`: Testnet uses `tipper_id`, `amount_units`, `payment_intent_id`, `metadata` and `updated_at`; Mainnet also has `sender_id`, `amount`, `reference_id`, `request_id`, `expires_at` and `settled_at`. This needs API/ledger semantics review before schema consolidation; do not copy columns blindly.
- `gh_domain_outbox`: Testnet has `replayed_at` and an ALWAYS identity; Mainnet lacks `replayed_at` and uses BY DEFAULT identity. Align event replay semantics and ID-generation compatibility before changing either database.

This is a column-set comparison of common public tables, not a complete comparison of constraints, indexes, functions, triggers, storage policies or RLS expressions. It identifies concrete reconciliation work, not permission to alter production schemas.


### Current application-source divergence

A fresh GitHub compare of the actual `main` and `testnet` branch heads confirms 601 commits ahead / 406 behind and 300 changed paths: 108 added, 189 modified and 3 removed. Of these, 260 paths are under application/API/component code. Major Testnet-side additions include:

- 14 productivity API routes plus the productivity page;
- marketplace seller follows/questions, verified reviews, offers, storefronts, returns and checkout groups;
- community invitations, join requests, polls and statistics;
- creator drafts, scheduled publishing and creator analytics/export;
- messaging scheduled/expiry routes and additional group workflows;
- research workspace, advanced analytics and evidence workflows;
- social presence, profile/feed and notification improvements; and
- a large set of experience/design-system styles.

The compare also contains Mainnet-specific payment, withdrawal, identity and compliance protections that must remain effective after shared features are ported. Therefore neither a bulk merge nor a branch reset is safe. Every shared feature needs a scoped source/dependency/schema review, while the Mainnet financial execution gates remain environment-specific. The 300-path comparison is the current code-level parity blocker; this report does not claim those features have been integrated.


### Productivity feature is source-code-only at present

The Testnet branch contains 14 productivity API routes and a workspace page. The routes call `gh_productivity_projects`, `gh_productivity_project_members`, `gh_productivity_tasks` and `gh_productivity_workflows` (plus related activity/automation tables). None of the two live public schemas contains productivity/task/workflow tables. The Testnet tree stores the SQL in `docs/database-proposals/RUN631`–`RUN638` and `supabase/proposals/`, not in the applied migration chain. As a result, the UI/API feature is not backed by the live databases and can return unavailable responses. It must be converted from proposals into reviewed, tested, environment-specific migrations before this feature is claimed as complete or ported to Mainnet.


### Individual open-PR triage — 24 December 2026

| PR | Scope and evidence | Disposition |
|---|---|---|
| #41 | Phase 7 Mainnet controlled-rollout gates; 15 files / 26 commits; branch base is 7 commits behind current `main`. | Keep draft. Useful release-gate work, but rebase and execute the new checks before merge; it does not close the feature-parity gap. |
| #27 | Mainnet withdrawal lockdown and release gates; 84 files / 25 commits; 48 commits behind current `main`. Its 18 December Testnet preview reported 673/673 prebuild checks and a READY build at that earlier head. | Keep as the single candidate for this scope. Rebase and rerun all checks; preserve fail-closed Mainnet withdrawals/A2U. |
| #12 | Mainnet live-schema reconciliation; 2 files / 3 commits. | Keep as a readiness blocker. Update its dated inventory with the live 24 December history/table evidence and complete per-row mapping; do not apply migrations from this PR. |
| #11 | Cross-user profiles, follow, likes and direct messaging; 26 files / 31 commits. The Testnet profile migration is already recorded under its generated remote version and must not be replayed. | Keep. The migration-manifest validator correction is on its branch, but there is no fresh executable CI result and the branch is stale. Rebase and validate before merge. |
| #10 | Public profile viewing/social profile; 31 files / 59 commits. A direct comparison with #11 shows 33 changed paths and neither branch is a superset of the other. | Keep. Review and integrate its unique UI/profile changes separately; do not close as a duplicate or merge both branches wholesale. |
| #7 | Mainnet Pi-only compliance and deployment hardening; 25 files / 30 commits. It carries the RUN679 SQL source candidate missing from current `main`. | Keep. The 12 index effects are present in live Mainnet, but the source artifact is not in current `main`; restore/reconcile its provenance and hash before classifying it as exact source. Never replay it. |
| #6 | Vercel prebuild and dependency-security gates; 15 files / 22 commits. | Keep. It is distinct from #7 (the branches diverge in both directions); rebase and rerun lockfile, workflow and dependency audits. |
| #5 | Mainnet authentication/control-plane wiring; 8 files / 22 commits. | Keep. Review its Mainnet-applied schema-alignment migration and Testnet hold separately; no replay or bulk history repair. Rebase and rerun CI. |
| #1 | Testnet identity regression-test isolation; 5 files / 5 commits. | Keep. Rebase onto current `testnet`; its prior dependency audit failure must be rerun and resolved. |
| #45 | This audit's migration-layout count correction and reconciliation report; 2 files / 7 commits. | Keep draft. The Vercel status context is green but the corresponding deployment is actually CANCELED by the ignored-build-step rule; this is not a successful build. |

PR #25 was closed without merging after a direct commit comparison established that PR #27 is its descendant and contains all five PR #25 commits plus 20 additional commits. Its branch remains available for reference. The nine existing PRs above plus this new audit PR #45 are the current ten open PRs. No PR was merged in this pass.


### Current Testnet branch source inventory

The current `testnet` branch is a separate source snapshot and has its own internally consistent manifest:

- `supabase/migrations/`: 289 SQL files.
- `supabase/migrations-mainnet/`: 3 Mainnet-only SQL files, all held from Testnet application.
- Combined source inventory: 292 SQL files; `MIGRATION-SOURCE-MANIFEST.csv` has 292 data rows and `VERIFIED_MANIFEST.txt` / `supabase/TESTNET_APPLY_ORDER.md` both report 292.
- Its policy classifies 12 Testnet-only files and 3 Mainnet-only files. The extra Testnet source migration relative to the Mainnet branch is the Testnet-specific RUN757 message INSERT grant.

This is distinct from the current `main` branch source inventory (288 canonical + 12 Mainnet-only = 300). The branch-specific counts are not interchangeable; use the environment's own branch, manifest, release gate and remote migration history when preparing a deployment.


## RUN679 source recovery and refreshed live inventory — 28 December 2026

- Recovered the original RUN679 SQL source from the historical PR #7 branch and restored it to the isolated `supabase/migrations-mainnet/` directory.
- Source file: `20261211215020_run679_mainnet_policy_index_cleanup.sql`; 1,845 bytes; SHA-256 `7e9b44f60a017b2542be16f64183d13ab68d5d55201343506ef29fccc65c8713`.
- The file contains one duplicate deny-policy cleanup and twelve additive foreign-key indexes. It is a Mainnet-only historical source record; it must not be replayed on Mainnet or applied to Testnet.
- Provenance is improved, but the live migration history stores only version/name and does not store the deployed SQL checksum or commit. The RUN679 record is therefore classified as recovered-source/pending deployed-hash and schema-effect verification, not an exact deployed-byte match.
- Fresh live migration history: Mainnet 138 rows; Testnet 279 rows. The previous 137-row Mainnet figure is stale.
- Exact deployed-source checksum matches remain 10; 7 normalized-content candidates remain under separate review; 120 rows remain unresolved after those candidates. RUN679 remains outside the exact-checksum count until the deployed artifact/commit and resulting schema effects are independently verified.
- The Mainnet release hold remains in force. No migration was applied, no history row was edited, no user data was changed, and no production deployment was promoted.
