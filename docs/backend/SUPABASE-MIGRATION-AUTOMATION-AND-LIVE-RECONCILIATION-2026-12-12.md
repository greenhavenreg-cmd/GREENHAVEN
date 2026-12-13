# GreenHaven Supabase migration automation and live reconciliation

**Source archive:** `GREENHAVEN-0.338.282-TESTNET-SUPABASE-RECONCILIATION-2026-12-12.zip`  
**Source archive SHA-256:** `b89da7f4ede15a8d927db02beee357f203e1c2eac4d6c402c45e043517e9570e`  
**Audit date:** 2026-12-12  
**Disposition:** Automation foundation implemented; live migration release remains BLOCKED. No remote schema, migration history, data, Vercel configuration, or GitHub branch was changed by this patch.

## 1. Live project facts

Both configured Supabase projects are `ACTIVE_HEALTHY` on PostgreSQL `17.12.0.000` in `eu-west-1`.

| Evidence | Testnet | Mainnet |
|---|---:|---:|
| Project ref | `jhlsjnmfpakvibuuoygx` | `zvxymzwahfafeuyxvpzz` |
| Remote migration-history rows | 270 | 127 |
| Public tables returned by catalog inspection | 180 | 104 |
| Public tables with RLS enabled | 180/180 | 104/104 |
| Advisor findings: RLS enabled, no policy | 42 | 3 |
| Advisor findings: unindexed foreign key | 1 | 0 |
| Advisor findings: unused indexes | 184 | 141 |

All table counts and findings are point-in-time snapshots from the connected projects. An RLS-enabled table with no policies is normally inaccessible to client roles, but each table still needs an explicit access/grant review to verify that this is the intended deny-by-default design. Do not add permissive policies just to silence the advisor.

Unused-index findings are not deletion instructions. They may reflect low traffic or recently reset statistics; review query plans and workload evidence before removing any index.

## 2. Schema comparison

The live public catalogs contain 92 table names in common, 88 Testnet-only table names, and 12 Mainnet-only table names. Eight shared tables have column/definition differences in the returned catalog metadata:

- `gh_company_revenue_events`
- `gh_creator_profiles`
- `gh_domain_outbox`
- `gh_marketplace_orders`
- `gh_post_curations`
- `gh_social_notifications`
- `gh_tip_intents`
- `ghc_connection_requests`

This is not proof that 100 tables are missing or that all 88/12 differences are defects. GreenHaven deliberately has environment-specific features and financial rails. Each table and column difference must be classified as `EXPECTED_ENVIRONMENT_DIFFERENCE`, `MISSING_REQUIRED_OBJECT`, `UNAPPROVED_OBJECT`, or `UNRESOLVED` against feature gates, RPC usage, grants, RLS policies, triggers, and source SQL. No automatic schema mirroring is permitted.

The eight shared-table differences are substantive and should be reconciled in this order:

| Shared table | Testnet difference | Mainnet difference / concern |
|---|---|---|
| `gh_company_revenue_events` | `event_type` permits `creator_tip_revenue`; `paying_user_id` has a nonblank/length check | `creator_tip_revenue` is not in the check constraint; `paying_user_id` has no matching check |
| `gh_creator_profiles` | Has `settings jsonb`; `user_id` has a nonempty check | Has `category`, `creator_enabled`, `payout_status`, `website_url`; `user_id` lacks the matching check |
| `gh_domain_outbox` | Has `replayed_at`; tighter nonblank/length checks for aggregate/event/idempotency fields and nonnegative attempts | Missing `replayed_at` and those matching checks |
| `gh_marketplace_orders` | No `negotiated_offer_id` | Has nullable `negotiated_offer_id`, consistent with Mainnet-only offers feature but still requiring code/feature-gate review |
| `gh_post_curations` | Has `reward_percentage` with a 0–100 check | Column absent |
| `gh_social_notifications` | Narrower `entity_type` and `notification_type` allowed values | Allows additional community, marketplace, message, connection and event notification values |
| `gh_tip_intents` | Has `payment_intent_id`, `metadata`, `updated_at`; uses `tipper_id`, initiated/awaiting_payment statuses, and its own currency/idempotency checks | Has `amount`, `sender_id`, `message`, `reference_id`, `request_id`, `expires_at`, `settled_at`; different nullability/default/check behavior and status vocabulary |
| `ghc_connection_requests` | `intents` is jsonb without the array-size check | `intents` is constrained to a JSON array with at most 20 items |

The `gh_tip_intents` and `gh_social_notifications` differences are particularly important for API compatibility and must not be reconciled with a blind column-copy migration. Trace their active RPCs, route payloads, and notification producers before designing separate additive migrations.

## 2A. Extensions and advisor findings

The five installed extensions common to both projects have matching versions: `pg_stat_statements 1.11`, `supabase_vault 0.3.2`, `pgcrypto 1.3`, `plpgsql 1.0`, and `uuid-ossp 1.1`. Testnet additionally has `pg_net 0.20.4` and `pg_cron 1.6.4`; these are not installed on Mainnet. Do not assume scheduled outbox/HTTP work is available on Mainnet. If that capability is required there, provision it through a separately reviewed Mainnet change after checking plan support, secrets, job ownership and rollback.

Neither project returned advisor findings at warning severity or above. INFO findings remain: RLS enabled with no policy (Testnet 42; Mainnet 3), unused indexes (Testnet 184; Mainnet 141), and one unindexed Testnet foreign key on `premium_curation_collection_items.post_id` (`premium_curation_collection_items_post_id_fkey`). The three Mainnet policy-less tables are `gh_company_revenue_events`, `gh_security_events`, and `gh_security_rate_limit_buckets`. These should be checked against server-only grants and service-role RPC paths; do not add broad client policies. The Testnet FK index is a performance follow-up candidate, but must be added only as a new reviewed migration after checking query plans and exact SQL history. Do not drop unused indexes from advisor output alone.

## 3. Migration source and history

The archive contains 279 canonical Testnet files in `supabase/migrations/`, one isolated Mainnet file in `supabase/migrations-mainnet/`, and a 280-row `MIGRATION-SOURCE-MANIFEST.csv` covering both environment source directories.

Testnet's live history contains 271 records. Its latest records are RUN701 under remote version `20261212172733`, RUN702 under `20261212172826`, and the membership-statistics migration under `20261212203721`. The local policy now contains exact aliases for all observed generated Testnet names, including these three records. These aliases only reconcile history identity; they do not assert that all SQL effects or checksums are equivalent.

Mainnet's live history contains 127 records. RUN679 is recorded remotely as `20261211215020` / `run679_mainnet_policy_index_cleanup`, but its original SQL file is absent from the supplied source tree. The existing policy correctly records it as a remote-only source gap and says `SOURCE_SQL_MISSING_DO_NOT_REPLAY`. Recover and hash the original SQL before claiming source completeness. Never replay RUN679.

The isolated Mainnet candidate `20261211220000_run684_mainnet_atomic_pi_marketplace.sql` remains `REVIEW_REQUIRED_NOT_APPROVED`. It is not present in the observed Mainnet history and must not be applied until independently rehearsed and approved.

Migration record counts are not a parity target. Mainnet contains generated/composite records, and remote migration versions can differ from source filename timestamps. A safe reconciliation requires per-record source mapping, exact SQL hashes, dependencies, object effects, and post-migration catalog evidence. Literal filename or count matching is insufficient.

## RUN707 exact Testnet history mapping (read-only, 12 December 2026)

A fresh read-only read of Testnet `jhlsjnmfpakvibuuoygx` returned 271 migration-history rows. After applying exact source filename/version matches and the explicit version/name aliases in `config/migration-reconciliation-policy.json`, 270 rows map to unique local source files. One row remains intentionally unresolved: the second `run406_server_read_privilege_reconciliation` record at remote version `20261125075936`, because the same migration name already appears at `20261125075911`. Do not delete, repair, or collapse this duplicate without provenance and schema-effect evidence.

Nine local source files have no unique Testnet history mapping. They are not a blanket queue to apply: `20261129120001_run520_payout_failure_auto_refund.sql`, `20261207130000_run644_community_governance_lifecycle.sql`, `20261207170000_run648_marketplace_seller_relationships.sql`, `20261207180000_run649_verified_marketplace_reviews.sql`, `20261207190000_run650_marketplace_offers_returns_storefront.sql`, `20261207210000_run655_atomic_social_domain_outbox_producers.sql`, and `20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql` remain review/validation candidates; `20261211030857_gh_auth_control_plane_durable.sql` and `20261211164113_gh_auth_control_plane_schema_alignment.sql` are documented as Mainnet-applied and not Testnet-applied. The exact source inventory is 279 Testnet files; the count difference alone would have hidden the duplicate row and these different source dispositions.

All recognized generated remote names are explicit aliases, never fuzzy-matched at runtime. Alias identity is not SQL checksum/effect proof. Reconciliation remains blocked by the duplicate RUN406 row and the seven review candidates; do not run `supabase db push`, `migration repair`, or apply pending source automatically.

## 4. Automation added

- `scripts/lib/supabase-migration-layout.mjs` validates timestamped SQL names, duplicate versions, empty files, environment-specific migration directories, project references, and the Mainnet fail-closed contract.
- `scripts/check-supabase-migration-layout.mjs` runs the source boundary check.
- `scripts/test-supabase-migration-layout.mjs` covers duplicate versions, Mainnet-only leakage, unclassified Mainnet files, and Mainnet auto-apply rejection.
- `.github/workflows/supabase-testnet-migrations.yml` runs source checks for PRs to `testnet`; on pushes/manual preflight it links only the exact Testnet project and captures `supabase migration list --remote` output as a short-lived artifact. It does not run `db push`. The CLI compares migration timestamps only; with the generated RUN701/RUN702 aliases, a dry-run could misleadingly propose already-applied SQL for replay, so it remains disabled until exact history reconciliation is complete. It requires GitHub Actions secrets `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD_TESTNET` (values are never stored in source).
- `.github/workflows/supabase-mainnet-migration-preflight.yml` is manual-only and source-only. It validates Mainnet isolation, the RUN679 source gap and RUN684 hold; it has no Mainnet credentials, no database connection and no migration apply step.

Neither workflow runs `db push`, `migration repair`, or a remote reset. The Testnet workflow uses only Testnet credentials; the Mainnet workflow has no Mainnet credentials or database connection. This is intentional: current source/history mapping and schema-effect reconciliation are not complete. The workflow is a read-only preflight, not a claim that remote migrations are automatically linked or deployed.

## 5. Release blockers before enabling Testnet apply

1. Resolve the duplicate RUN406 history record and independently verify SQL effects for all 270 uniquely mapped Testnet records; generated aliases do not prove checksum/effect equivalence.
2. Explain every source migration not mapped to Testnet history; classify it as pending, already applied under an alias, proposal, held, or intentionally excluded.
3. Recover and hash the missing RUN679 SQL for Mainnet source provenance; do not replay it.
4. Reconcile the 88/12 environment-specific table sets and eight shared-table definition differences against source SQL, RPCs, grants, RLS, triggers, and feature gates.
5. Rehearse the complete intended Testnet upgrade path on disposable PostgreSQL 17 using the actual Supabase config, extensions, auth/storage prerequisites, and seed constraints.
6. Run financial idempotency/concurrency and rollback/recovery tests on the exact candidate.
7. Require a reviewed migration manifest bound to an immutable source commit, exact project ref, migration versions and checksums before introducing any apply step.

## 6. Local rehearsal prerequisites and current limits

The supplied `supabase/config.toml` currently contains only the `notification-push-worker` JWT override; it has not yet been exercised as a complete local Supabase stack configuration. The local environment used for this source pass is Node `22.16.0`, with no `node_modules`, Supabase CLI or Docker Engine. The project requires Node `24.15.0`. The static suite was attempted and reached RUN667, then stopped because the `typescript` dependency was not installed. The prebuild inventory lists 658 checks, but the full prebuild, dependency-backed typecheck/lint/build, local PostgreSQL 17 rehearsal and disposable rollback tests are not claimed as completed.

The GitHub Testnet workflow installs the pinned Supabase CLI and requires `SUPABASE_ACCESS_TOKEN` plus `SUPABASE_DB_PASSWORD_TESTNET` as Actions secrets. It links only the Testnet ref and captures the remote migration list. It intentionally does not run `db push`, `db diff`, `migration repair` or a remote reset. The Mainnet workflow does not use Mainnet secrets or connect to Mainnet.

## 7. Mainnet policy

Mainnet remains read-only and independently gated. No Mainnet database credentials are used by the Testnet workflow. No Mainnet migration is applied, repaired, or promoted. The one Mainnet-only RUN684 migration remains held. Mainnet release work must use a separate allow-listed migration bundle and explicit operator approval; it must never point the shared 279-file Testnet migration directory at Mainnet.

## 8. Source identity correction

The uploaded package metadata was `0.338.282`; several active source identity files referenced `0.338.280` / `0.338.281`. This patch synchronizes the app release identity, release parity, Mainnet contract, release-plan status, README and current RUN700 documents to `0.338.282`. The existing Plans 1–6 gate remains open; this is still a review candidate, not a production release.
