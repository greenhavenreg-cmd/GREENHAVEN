# RUN728 — Mainnet/Testnet reconciliation and source recovery

**Candidate:** GreenHaven `0.338.283` / RUN725 archive  
**Date:** 2026-12-13  
**Scope:** Mainnet migration ledger and source hashes; six held Testnet migrations; authoritative RPC source recovery; old GitHub `main` comparison.  
**Execution boundary:** Read-only live database inspection. Source-only proposal files added to this review copy. No migration applied, no database write, no GitHub push/PR, no Vercel deployment, no Mainnet promotion.

## Executive result

- Mainnet's live migration ledger has **127 rows**, first `20261210063512`, last `20261211215020` (`run679_mainnet_policy_index_cleanup`). The older release plan says 127 rows; its count is stale by one.
- `config/mainnet-release-contract.json` identifies RUN700 / `0.338.283` and 127 live rows. `release/mainnet/release-contract.json` and `release/mainnet/README.md` still identify RUN690 / `0.338.271` and 127 rows. These files are inconsistent and must be reconciled as one release contract, not patched independently.
- Mainnet's migration history stores executed SQL in `supabase_migrations.schema_migrations.statements`, not the original source SHA-256. I computed SHA-256 over the stored statement text. For the three held marketplace migrations also present in Mainnet history, those deployed hashes differ from the raw source-file SHA-256 and their stored statement byte counts are smaller. Thus the name/version relationship is identifiable, but byte-exact source identity is **not proven**. No source hash was substituted or inferred.
- The six held Testnet migrations have been individually inspected. The prerequisite `gh_domain_outbox` table and exact `gh_outbox_enqueue(text,text,text,jsonb,text,integer)` function are present on Testnet; RUN598 is in Testnet history. Earlier checks using the wrong RPC signature were false negatives. RUN655/RUN656 still require disposable PostgreSQL 17 concurrency/rollback acceptance.
- Two RPC source gaps have now been recovered into a source-only proposal from authoritative live definitions: `gh_call_incoming_for_user` from Testnet (its Mainnet counterpart has an incompatible response shape), and `gh_discovery_candidates` from Mainnet (absent on Testnet). All 25 discovery dependency columns were verified present on both projects. The proposal is not an applied migration.
- The old GitHub `main` branch is 34 commits ahead of its merge base and `testnet` is 199 commits ahead. The comparison has 84 main-only added paths, 213 modified paths and 3 removed paths. All 75 feature-bearing additions checked are already present in the RUN725 archive; representative productivity, research, creator publishing, marketplace, community and release-boundary checks pass. No cherry-pick is justified from this inventory alone.

## 1. Mainnet migration ledger and source hashes

### Live ledger

| Item | Live value |
|---|---|
| Canonical Mainnet project | `zvxymzwahfafeuyxvpzz` |
| Live rows | 127 |
| First version | `20261210063512` |
| Latest version | `20261211215020` |
| Latest migration name | `run679_mainnet_policy_index_cleanup` |
| Mainnet-only candidate SQL | `20261211220000_run684_mainnet_atomic_pi_marketplace.sql` — not recorded as applied |

The current `release/mainnet/migration-plan.json` still records 127 rows, 0 byte-exact source mappings, 7 normalized-content candidates and 120 unmatched. If its two identity mappings are retained, the corrected arithmetic is 127 rows, 2 identity-mapped rows and **125 unmatched**. This is not a claim that the two mappings are byte-hash verified.

### Conflicting release metadata

| File | Release identity | Live rows recorded |
|---|---|---:|
| `config/mainnet-release-contract.json` | RUN700 / `0.338.283` | 127 |
| `release/mainnet/release-contract.json` | RUN690 / `0.338.271` | 126 |
| `release/mainnet/README.md` | RUN690 / `0.338.271` | 126 |
| `release/mainnet/migration-plan.json` | RUN684 | 126 |

The review copy intentionally leaves these files unchanged: 125 live rows remain unresolved under the current mapping declaration, and the release metadata cannot honestly be marked reconciled until those rows are mapped to exact source SQL/effects.

### Source/deployed hash comparison

SHA-256 values below are computed independently: source hash over the exact checked-in `.sql` bytes; deployed hash over `array_to_string(schema_migrations.statements, E'\\n')` read from Mainnet.

| Migration identity | Mainnet version | Source bytes | Source SHA-256 | Deployed bytes | Deployed SQL SHA-256 |
|---|---:|---:|---|---:|---|
| RUN648 seller relationships | `20261210074355` | 13,262 | `ca8caaa27cb57783b930e84182e456d584dfe246ea12ea770ec21778187d6411` | 10,874 | `c99691f6fcca09df2bbaadd511bba1bc2dba1cdbe9a293683ee697e532bcbba1` |
| RUN649 verified reviews | `20261210074417` | 8,505 | `d1f41f3e3fb80031def45949a5c380b9acd08622436fc6d15a6d070933c90ddd` | 7,235 | `75d04ae5dfb1f87269deb532cc368579e2249a69cf7fd6b3b470095df396cbb1` |
| RUN650 offers/returns/storefront | `20261210074806` | 38,842 | `d6413d80ee3870c6c85a145e3e19d9887d8dc1bf4044728db51c2f3a717a4cf8` | 26,205 | `81e1a98e82ba57819f4d7966cca2d4fd012a7681bc3b9b41f451ba7ac712eb80` |
| Pi identity base migration | `20261210063603` | 1,771 | `eb8a55adf6e2a77f75fff1522075746805bee143183e4f7a2bb310369fc59e5a` | 1,216 | `65455d9992f01f65975f75a37e60ede57ef4053c61c471e1be5037ccf57f6f95` |
| Auth control plane durable | `20261211030857` | 5,384 | `0044b81d716e60ea33d38b3a229cb1fee8c0458ddc31ccf73793ad1f803e89d9` | 5,349 | `9e49b1d1002d21c3b8e1a83509a7858d90ab12955baf43ce24a24f27c7207fe7` |
| Auth control plane alignment | `20261211164113` | 8,087 | `cb85198604fcaaedab927cba4727a0bca7d52b5ceaedb51d3a60e6e8c0d0e989` | 8,138 | `22a60ff3e02c2e38546c2e93dfa95793e83969ced5c97fce4a15f16c16730fc6` |

These unequal hashes do not by themselves prove semantic drift: Supabase's stored statement text is not the original source file byte stream. They do prove that a raw SHA comparison cannot certify byte identity. A semantic SQL diff and effect-level verification are still required for every history row.

### Notable name/version mismatches

- RUN644's source file is `20261207130000_run644_community_governance_lifecycle.sql`; Mainnet instead has `run672_community_governance_null_role_and_lifecycle_hardening` at `20261210073543` (deployed SQL SHA-256 `7dd9bd6832416fd22a349f34ef011733d79e3ef70d8ebf0fc20b5ea4f04f35c6`). This is not an exact source-name/hash mapping.
- RUN656's source file is `20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql`; Mainnet instead has `20261208200000_run656_connection_requests_atomicity_and_block_integrity` at `20261210083226` (deployed SQL SHA-256 `b610ff7684fad86a1f50b8d8afb9125c71c250b0562855abe57066cb21d40075`). Same timestamp prefix is not source identity.
- Mainnet's `run679_mainnet_policy_index_cleanup` and `run672_mainnet_privilege_defaults_lockdown` have no matching migration SQL file in the RUN725 source tree. The RUN679 dependency remediation scripts are not a substitute for the missing SQL migration source.
- RUN648/RUN649/RUN650 do have matching migration stems in Mainnet history, but their stored SQL hashes differ from raw source hashes; do not replay them and do not call them byte-verified.

## 2. Held Testnet migrations — individual review

Testnet project: `jhlsjnmfpakvibuuoygx`, PostgreSQL 17.12. None of these six held migrations is recorded in Testnet migration history. Their current source SHA-256 values are from the RUN725 source files.

| Migration | Source SHA-256 | Objects / controls reviewed | Dependency and decision |
|---|---|---|---|
| RUN644 `20261207130000_run644_community_governance_lifecycle.sql` | `2a988da25e683314aac5865df6457ae3843c62b944b143817f29d544e373aed3` | 10 SECURITY DEFINER functions; NULL-safe role checks; event RSVP requires active membership; resource upsert checks community ownership; 4 new/changed privileged RPCs explicitly revoked from PUBLIC/anon/authenticated and granted to service_role. Fixed `search_path=public`; no new tables. | Depends on existing Community governance tables, membership/role helpers and notification append function. Static acceptance 30/30. Hold for PostgreSQL 17 SQL acceptance and review of all pre-existing helper ACLs; no broad client policies needed. |
| RUN648 `20261207170000_run648_marketplace_seller_relationships.sql` | `ca8caaa27cb57783b930e84182e456d584dfe246ea12ea770ec21778187d6411` | 2 tables; 6 SECURITY DEFINER RPCs; RLS enabled, direct client access revoked, deny-all policies; idempotent follow/unfollow; seller/listing ownership checks; Q&A idempotency and one-way answer. | Depends on canonical Marketplace listings. Static acceptance 39/39. Mainnet history contains same migration stem at version `20261210074355`, but deployed hash is not raw-source identical. Hold for Testnet SQL replay/ACL and concurrency rehearsal. |
| RUN649 `20261207180000_run649_verified_marketplace_reviews.sql` | `d1f41f3e3fb80031def45949a5c380b9acd08622436fc6d15a6d070933c90ddd` | 1 table; 3 SECURITY DEFINER RPCs; RLS and deny-all client policy; unique review per order; review requires buyer-owned completed order with verified payment; one-time seller response. | Depends on canonical orders/listings and verified payment fields. Static acceptance 38/38. Mainnet history contains same migration stem at `20261210074417`, deployed hash differs. Hold for SQL acceptance and concurrency/idempotency tests. |
| RUN650 `20261207190000_run650_marketplace_offers_returns_storefront.sql` | `d6413d80ee3870c6c85a145e3e19d9887d8dc1bf4044728db51c2f3a717a4cf8` | 4 tables; 12 SECURITY DEFINER RPCs; RLS, deny-all policies and service-role-only grants. Accepted offer price comes from locked row; order conversion locks offer/listing and reserves inventory; return eligibility requires verified payment/delivery window; seller approval does not itself issue refund; checkout groups enforce same buyer/currency; reconciliation is read-only. | Depends on listings, orders, variants, payment intents, GHC transaction ledger and immutable proceeds snapshot. Static acceptance 67/67. Mainnet history contains same migration stem at `20261210074806`, deployed hash differs. Hold for PG17 inventory/offer/idempotency concurrency and financial ledger acceptance. |
| RUN655 `20261207210000_run655_atomic_social_domain_outbox_producers.sql` | `b3749bcf52b963780036a4ee9d05fb11025ae8b52df184f01e59f5fe48a37b` | 14 SECURITY DEFINER functions and 9 AFTER triggers; event allowlist; helper and trigger-function EXECUTE revoked from all API roles; outbox writes share source-row transaction. | Testnet prerequisite `gh_domain_outbox` and exact `gh_outbox_enqueue(text,text,text,jsonb,text,integer)` are present; RUN598 is recorded in Testnet history. The earlier apparent missing function was caused by checking the wrong signature. Static acceptance 48/48. Still hold for disposable PG17 rollback, 64-way enqueue, 8-worker SKIP LOCKED, dedupe, lease/retry/dead-letter and acknowledgement tests. |
| RUN656 `20261208200000_run656_social_graph_atomicity_and_relationship_integrity.sql` | `ba57978f0e38e6da5c27b71fe6aefe2d264f9e2a7700467f9767cd756b57368e` | 8 SECURITY DEFINER functions and one trigger; common pair advisory lock for request/accept/block; stale notification revalidation; block cleanup and outbox cancellation; narrow service-role RPC grants. | Testnet has all referenced connection, match, block, follow, notification and outbox tables plus RUN598 enqueue function. RUN656-specific `gh_connection_outbox_emit` and `gh_outbox_status` are absent, as expected before migration. Static acceptance 36/36. Still hold for two-session block-vs-accept race, rollback, duplicate request and outbox/notification consistency tests. |

### Testnet prerequisite catalog verification

Read-only catalog checks confirmed all of the following exist on Testnet: `gh_domain_outbox`, `gh_outbox_enqueue(text,text,text,jsonb,text,integer)`, `gh_community_invitations`, `gh_community_members`, `gh_conversation_members`, `gh_conversations`, `gh_messages`, `ghc_transactions`, `ghc_membership_entitlements`, `ghc_payment_intents`, `ghc_user_blocks`, `ghc_connection_requests`, `ghc_connection_contexts`, `ghc_match_signals`, and `gh_social_notifications`.

`gh_connection_outbox_emit(text,uuid,text,text)` and `gh_outbox_status(text)` are absent on Testnet, as expected because RUN656 is held. `ghc_connection_request_upsert(...)` already exists and RUN656 would replace it; verify exact current definition and preserve lock ordering during rehearsal.

## 3. Authoritative RPC source recovery

Created `supabase/proposals/20261213_authoritative_rpc_source_recovery.sql` and `supabase/tests/run728_authoritative_rpc_source_recovery_acceptance.sql`.

### `gh_call_incoming_for_user(text)`

- Source of truth: live Testnet catalog.
- Definition SHA-256 from `pg_get_functiondef`: `151c94d3fb3a6b837289c0a492da897fec2248c20c64b7e75f12d545ab43f13b`.
- Present on Testnet and Mainnet, but definitions differ.
- Testnet returns `{ok, call}` with a single latest ringing call; the application route reads `data.call`.
- Mainnet returns `{ok, calls}` with an array. The current application route does not consume `data.calls`. **Do not copy Mainnet's version over Testnet or promote it without a route contract change.**
- Testnet ACL: SECURITY DEFINER, `search_path=pg_catalog, public, pg_temp`, service_role execute only.

### `gh_discovery_candidates(text,integer,timestamptz,text,text)`

- Source of truth: live Mainnet catalog.
- Definition SHA-256 from `pg_get_functiondef`: `ba2f5510b058ade0de864ca39c1090ddc7cd84644d3daaaf825608ec65e8c6ab`.
- Present on Mainnet, absent on Testnet.
- Returns the table rowset expected by `app/api/social/people/discover/route.ts`; actor ID is taken from the authenticated session in the route, and the RPC is service_role-only.
- Applies profile visibility and discovery preferences, matches-only mutual-like checks, block/mute/pass/follow/connection/pending-request suppression, bounded limit and cursor.
- All 25 referenced columns were verified present in both Testnet and Mainnet.
- Mainnet ACL: SECURITY DEFINER, fixed `search_path=pg_catalog, public, pg_temp`, service_role execute only.

The proposal preserves both authoritative definitions and ACL boundaries. It remains under `supabase/proposals/`; it is not an approved migration. The source-drift checker now reports zero untracked RPC gaps (3/3), and the new RUN728 proposal contract checker passes 9/9. The disposable SQL acceptance file was authored but **not executed** against either live project.

## 4. GitHub `main` feature comparison and recovery decision

Repository: `greenhavenreg-cmd/GREENHAVEN`.

| Comparison | Result |
|---|---:|
| `main` ahead of merge base | 34 commits |
| `testnet` ahead of merge base | 199 commits |
| Main-only changed paths | 300 |
| Added on main relative to testnet | 84 |
| Modified | 213 |
| Removed | 3 |

All 75 feature-bearing main-only added paths checked exist in the RUN725 archive. The checked set includes:

- Community invitations, polls, requests, roles and statistics.
- Productivity projects, tasks, collaboration, approvals, workflows, reminders and analytics.
- Research analytics, premium analytics, advanced reports and collaborative workspace activity.
- Creator drafts, scheduled publishing, analytics and export.
- Marketplace seller follows, listing Q&A, reviews, offers, returns, storefronts, checkout groups and reconciliation.
- Membership benefits, premium access/curation, call history, scheduled messages and expiry.
- Internal outbox, messaging, creator publishing and push-notification workers.

Representative checks passed: RUN728 source-recovery contract 9/9; productivity 57/57; research 18/18; creator scheduled publishing 24/24; marketplace negotiation/protection 67/67; RUN648 39/39; RUN649 38/38; RUN644 30/30; RUN655 48/48; RUN656 36/36; RUN510 RPC source drift 3/3; Mainnet isolation 16/16; Mainnet boundary 28/28; shared release parity 19/19.

The three main-only removals include the old `ensure-member` route and obsolete deployment/environment docs. They were not restored. Reintroducing a removed membership route without a security review would be unsafe. The 213 modified paths contain substantial later hardening and UI evolution; do not wholesale cherry-pick them. No missing feature was proven to justify a cherry-pick in this pass.

## 5. Remaining blockers and next safe steps

1. Reconcile the 127 Mainnet rows individually to the exact deployed SQL text, original source file, source SHA-256, deployed commit and post-migration schema effect. The two auth source-name mappings and the source-name matches for RUN648/649/650 are not yet byte-hash proof.
2. Locate/recover the absent RUN672/RUN679 Mainnet migration SQL sources from authoritative deployed statements or immutable CI artifacts. Do not fabricate files from migration names.
3. Update the four Mainnet release metadata files together only after migration mapping and Testnet acceptance are complete.
4. Run the six held Testnet migrations on disposable PostgreSQL 17 in dependency order; run all SQL acceptance and concurrency scripts. RUN655/RUN656 remain blocked until the outbox and pair-lock races pass.
5. Review `gh_call_incoming_for_user` Testnet/Mainnet contract divergence before any Mainnet application promotion.
6. Keep all live database changes, GitHub branch changes and Vercel deployment behind explicit approval.

**No live database changes were made. No migrations were applied. No GitHub branches or pull requests were changed. No Vercel deployment was made.**
