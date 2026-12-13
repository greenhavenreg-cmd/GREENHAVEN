# RUN657 Testnet application overlay — 8 December 2026

## Target and release boundary

- Supabase project: `jhlsjnmfpakvibuuoygx`
- PostgreSQL: `17.12.0.000` (PostgreSQL 17)
- Project status at application: `ACTIVE_HEALTHY`
- Accepted source baseline: RUN547 (`0.338.200`)
- Candidate source: RUN657 (`0.338.269`)
- This is a Testnet-only database overlay. No Mainnet action, GitHub push, Vercel deployment, or production promotion was performed.

## Applied migrations

The Supabase migration application API assigned the following remote versions. Preserve these exact versions and names when reconciling migration history; do not replay the local timestamped files or use `supabase db push` until the source-to-remote mapping is formally reconciled.

| Application order | Remote version | Remote migration name | Local source file |
|---:|---|---|---|
| 1 | `20261208050040` | `run573_engagement_roster_pagination` | `20261203100001_run573_engagement_roster_pagination.sql` |
| 2 | `20261208050103` | `run574_unique_post_viewers` | `20261203110001_run574_unique_post_viewers.sql` |
| 3 | `20261208050113` | `run594_atomic_matching_block_boundary` | `20261203190000_run594_atomic_matching_block_boundary.sql` |
| 4 | `20261208050137` | `run596_phase7_search_keyset` | `20261203200000_run596_phase7_search_keyset.sql` |
| 5 | `20261208050153` | `run597_search_mute_privacy` | `20261203210000_run597_search_mute_privacy.sql` |
| 6 | `20261208050217` | `run598_phase7_matching_transactional_outbox` | `20261203220000_run598_phase7_matching_transactional_outbox.sql` |
| 7 | `20261208050325` | `run642_social_privacy_list_rpcs` | `20261207120000_run642_social_privacy_list_rpcs.sql` |
| 8 | `20261208050326` | `run645_referral_attribution_concurrency` | `20261207140000_run645_referral_attribution_concurrency.sql` |
| 9 | `20261208050339` | `phaseA_premium_service_entitlements` | `20261205100000_phaseA_premium_service_entitlements.sql` |
| 10 | `20261208050340` | `phaseB_creator_research_premium_entitlements` | `20261205120000_phaseB_creator_research_premium_entitlements.sql` |
| 11 | `20261208050355` | `run616_community_chat_membership_automation` | `20261204120000_run616_community_chat_membership_automation.sql` |

The remote `run572_feed_view_count_hydration` record (`20261203024545`) already existed and was not replayed. The source file `20261203090001_gh_post_feed_view_counts.sql` is an alias/canonical-source reconciliation item, not an additional migration to apply blindly.

## Post-application verification

- All 11 application records appear in remote migration history.
- `gh_domain_outbox` and `gh_domain_outbox_replay_audit` exist.
- The outbox has RLS enabled; `anon` and `authenticated` cannot directly SELECT it.
- Six outbox RPCs are present. A transaction-local smoke test exercised enqueue idempotency, lease claim, acknowledgement, and cleanup; it left **zero** test rows and **zero** pending outbox rows.
- Feed unique-viewer, people-search, post-search, and creator-search RPC smoke calls returned valid empty responses for synthetic non-matching inputs.
- `gh_community_chat_membership_sync` trigger is installed.
- Premium service subscription and Curation Studio collection tables exist.
- Public base tables: **178**; RLS-enabled public base tables: **178**.
- Public SECURITY DEFINER functions: **352**; all **352** have a configured `search_path`; none are missing it.
- Existing Pi earnings payout request counts remained **9 paid** and **20 released** in the post-application check. No financial ledger rows or payout records were intentionally modified.

## Follow-up application after the initial report snapshot

After the initial eleven-migration overlay and its verification snapshot above, RUN641 was applied separately to this Testnet project and recorded by Supabase under remote version `20261208051559` with migration name `run641_messaging_scheduler_expiry`. The exact local source is `supabase/migrations/20261207110000_run641_messaging_scheduler_expiry.sql`. The migration was smoke-checked after application. Do not replay the local timestamped source file, hand-edit remote history, or use `supabase db push` until the source-to-remote mapping is reconciled.

This follow-up brings the post-RUN572 application total to twelve. Six migrations remain held; this does not mark RUN657 complete:

1. `20261207130000_run644_community_governance_lifecycle.sql` — replaces Community governance and moderation RPC behavior; verify authorization and two-account workflows.
2. `20261207170000_run648_marketplace_seller_relationships.sql` — Marketplace relationship/Q&A additions; verify current listing and seller schema.
3. `20261207180000_run649_verified_marketplace_reviews.sql` — verified-order review gates; verify canonical order/payment proof paths.
4. `20261207190000_run650_marketplace_offers_returns_storefront.sql` — offers, buyer protection, returns and storefront recovery; verify order and financial invariants.
5. `20261207210000_run655_atomic_social_domain_outbox_producers.sql` — installs event triggers on Community, Chat, GHC ledger, rewards, membership and Pi intents. Requires the RUN655 SQL acceptance and multi-connection outbox concurrency suite.
6. `20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql` — replaces Connect/Match/Block mutation paths and adds relationship notifications. Requires RUN656 two-session block/accept/request concurrency acceptance after RUN655.

Static source checks passed: RUN598 12/12, RUN655 48/48, RUN656 35/35, held-migration safety 6/6. These are not substitutes for the outstanding PostgreSQL integration/concurrency checks. The temporary PostgreSQL branch was not created; no branch cost was approved.

## Required next gate

1. Obtain/verify a restorable Testnet backup or an explicitly approved disposable PostgreSQL 17 rehearsal target.
2. Reconcile every source migration against remote history and live schema objects; do not alter migration history manually.
3. Run RUN641/644/648/649/650 feature acceptance and the RUN655/RUN656 database/concurrency harnesses with synthetic accounts/data.
4. Apply each remaining migration one at a time, then verify its catalog, RLS, ACL, and feature acceptance.
5. Deploy the matching application/worker release to the Testnet branch only after build and integration checks; then perform two-account, financial, Pi Browser and mobile acceptance.
6. Prepare a separate Mainnet plan only after Testnet acceptance is signed off.

## Safety boundary

Payout execution remains disabled as previously configured. No Mainnet migration, Mainnet environment change, real payout, wallet transfer, balance adjustment, or production deployment was performed in this overlay.
