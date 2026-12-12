# RUN684 — Mainnet source boundary, Pi-only checkout and product redesign

**Date:** 2026-12-11  
**Source archive inspected:** `GREENHAVEN-0.338.269-RUN683-MAINNET-ISOLATION-UX-2026-12-11.zip`  
**Network target:** Pi Mainnet  
**Status:** Mainnet source candidate; not production-certified and not approved for migration application.

## What changed

- Added `config/mainnet.env.example` as the Mainnet environment contract and removed Testnet unlock/A2U-only variables from that profile. The Testnet root `.env.example` remains fenced for the separate Testnet project.
- Added an explicit Mainnet release contract and migration plan. The RUN684 migration is classified `MAINNET_ONLY` in the canonical source inventory and the generated Testnet apply order explicitly says `DO_NOT_APPLY_TESTNET`.
- Added a Mainnet-only reservation RPC migration. It locks the authoritative listing row, checks the listing currency is `PI`, rejects replay of existing non-Pi orders, and delegates to the established variant/non-variant reservation RPC while the lock remains held. It is service-role only.
- Mainnet order creation now calls the dedicated RPC. The old client-side/preflight listing read was removed as an authority check; the database transaction is authoritative. Mainnet GHC legacy orders are blocked from payment and recovery. Listing creation, public listing retrieval and listing fee selection are pinned to Pi.
- Mainnet wallet now opens on the Pi rail and hides the GHC rail selector. Testnet keeps the existing dual-rail behaviour.
- Redesigned the Ecosystem directory with a clear hero, better category scale, improved visual rhythm and responsive motion. Added screen-level treatments for Profile cover, Marketplace cards, Wallet and Messages surfaces based on the supplied 110-second recording.

## Migration review — no automatic execution

The live Mainnet migration history was queried read-only on 2026-12-11: **126 rows**. Only the two auth-control-plane migrations in this source package could be mapped confidently to the source manifest (`20261211030857` and `20261211164113`). **124 history rows remain unmatched** to the current source filenames/hashes. This is a release blocker: do not use `supabase db push`, `migration repair`, or replay any source migration until every remote version has an exact source/effect mapping.

The RUN684 source migration `20261211220000_run684_mainnet_atomic_pi_marketplace.sql` is **not applied**. It delegates variant reservations only if the variant RPC exists; if that schema is not installed, it returns `VARIANT_CHECKOUT_NOT_READY` rather than falling back to a weaker stock path. It requires:
1. Exact PostgreSQL 17 rehearsal against a disposable clone of the current Mainnet schema.
2. Concurrent order creation vs listing currency mutation test (the listing row lock must serialize both).
3. GHC listing rejection, PI listing reservation, variant reservation, idempotency replay and duplicate-key tests.
4. ACL verification proving only `service_role` can execute the new function.
5. Review of existing `gh_marketplace_order_create_reserved` and `gh_marketplace_order_create_variant_reserved` definitions on the target schema.
6. Explicit operator approval before application.

The full source classification is in `supabase/MAINNET-MIGRATION-REVIEW-RUN684-2026-12-11.csv`; the summary and exact blockers are in `supabase/MAINNET-MIGRATION-PLAN-RUN684.json`. Classifications are not approval.

## Mainnet and Testnet separation

The two deployments must use separate Pi Developer Portal apps, Vercel projects, Supabase projects, credentials, Storage buckets, migration histories and domains. This source tree remains a shared historical code repository containing Testnet history and Testnet-specific source migrations. It is **not** falsely labelled a Testnet-free repository. The Mainnet deployment must consume only `config/mainnet.env.example` and the Mainnet release contract; the new `MAINNET_ONLY` migration is expressly excluded from Testnet.

The repository still needs a fully reconciled source-to-live mapping for 124 Mainnet migration-history records before a clean Mainnet-only migration package can be safely cut. Removing unmatched SQL files before that mapping would risk deleting the only available source for production schema objects.

## Verification performed

- RUN684 Mainnet boundary checker: run separately; see command result in delivery notes.
- Migration source inventory regenerated for 277 files, including one `MAINNET_ONLY` migration.
- Testnet migration order labels the RUN684 SQL as `DO_NOT_APPLY_TESTNET`.
- No Mainnet or Testnet database mutation.
- No migration applied.
- No Vercel environment variable changed.
- No GitHub commit, merge or deployment performed from this local archive.
- Node 24.15.x full typecheck, lint, production build, PostgreSQL 17 concurrency rehearsal and Pi Browser visual acceptance remain outstanding.

## Screen redesign acceptance still needed

The supplied recording shows Ecosystem, Communities, Transport, Messages, Matches, Profile, Marketplace, Wallet and Notifications. RUN684 materially improves the directory and visual shell, profile cover, marketplace surfaces and Mainnet wallet rail. The full redesign still needs real device review for:
- Feed composition, story strip and post creation
- Communities discovery and empty-state usefulness
- Messaging inbox density and conversation navigation
- Match cards and trust context
- Profile content/cover crop and identity hierarchy
- Pi wallet loading, authorization, pending and unavailable states
- Notifications filters, error recovery and actionable items

No claim is made that the result is already superior to every leading social app or exchange. The goal is measurable task completion, clarity, security and mobile quality, validated on real devices.
