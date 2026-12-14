# Mainnet vs Testnet production-readiness audit — 2026-12-14

## Scope and safety boundary

Compared live Supabase projects:
- Mainnet: `zvxymzwahfafeuyxvpzz` (PostgreSQL 17.12)
- Testnet: `jhlsjnmfpakvibuuoygx` (PostgreSQL 17.12)

This audit is read-only against both databases. No production rows, schema, storage objects, or environment variables were changed. Testnet is a reference implementation only; its migrations are not assumed safe for Mainnet.

## Executive findings

| Area | Mainnet | Testnet reference | Mainnet action |
|---|---|---|---|
| Public tables | 104 | 180 | Reconcile missing feature schemas against source migrations |
| Daily GHC claims | No claim-streak table or daily-claim RPC | Claim-streak table and atomic daily-claim RPC exist | Port only after issuance guard and claim-integrity rehearsal |
| Referrals | No referral tables or referral RPCs | Codes, attribution and rewards tables/RPCs exist; 3 codes, no attributions/rewards | Enable attribution first; do not settle rewards until Mainnet qualifying-purchase economics are defined |
| Curation rewards | Rewarded curation RPC is an explicit Mainnet-disabled stub; no curation reward claim table | Rewarded curation RPC and balance-funded redistribution exist | Adapt with zero-sum ledger transfer and abuse limits; do not enable before ledger guard |
| Ledger issuance guard | No trigger found on `ghc_transactions` | Daily-claim-only issuance guard trigger exists | Critical prerequisite before any positive GHC reward path |
| Membership | Entitlement tables exist; GHC purchase RPC is intentionally disabled; Pi-verified activation path exists in application | Membership entitlements and lifecycle functions exist | Preserve Pi-verified subscription activation; keep GHC purchase rail disabled |
| Premium service subscriptions | No premium-service-subscription table | Table exists; currently no rows | Add Mainnet schema only after product/price/entitlement mapping is reconciled |
| Media storage | Media metadata/upload-session tables exist but `gh-media` bucket is absent | Private `gh-media` bucket exists (50 MiB limit; image/audio/video/PDF MIME allowlist); 11 media assets | Provision private bucket through supported Storage API, then test signed upload/download |
| Pi payouts / withdrawals | Mainnet payout flags fail closed; GHC withdrawal create/settle functions are disabled stubs | Testnet contains operational payout/withdrawal code paths | Keep all Pi transfer/withdrawal execution disabled on Mainnet |

Both projects report healthy status and no warning-level Supabase security, performance, or health findings at audit time. All inventoried public tables have RLS enabled. These checks do not replace application-level authorization review or adversarial tests.

## Verified Mainnet controls

- `ghc_purchase_membership` returns `GHC_MEMBERSHIP_PURCHASES_DISABLED_MAINNET`.
- `gh_post_curation_set_with_reward` returns `CURATION_REWARD_DISABLED_MAINNET`.
- `gh_rewards_mission_complete` returns `MISSION_REWARDS_DISABLED_MAINNET`.
- `ghc_withdrawal_create` and `ghc_withdrawal_settle` return `WITHDRAWALS_DISABLED_MAINNET`.
- The inspected privileged functions grant execution to `service_role` rather than PUBLIC/anon/authenticated.
- Mainnet has active internal GHC transfer RPC `ghc_execute_transfer`. This is distinct from Pi network transfers/withdrawals and must not be confused with those disabled rails.
- Mainnet has no `ghc_transactions` issuance trigger. Enabling daily claims or other positive GHC credits without first installing and testing a strict issuance guard would be unsafe.

## Testnet reference caveats

Testnet provides useful implementation material for:
- Atomic daily claim and streak state.
- One-time referral attribution and referral summaries.
- Curation preflight, weighted curation, reward claims, and balance-funded redistribution.
- Private media bucket configuration and upload metadata.

However, Testnet must not be copied wholesale:
- Its referral reward queue is based on a qualifying GHC membership charge. Mainnet intentionally disables GHC membership purchases and uses Pi-verified membership activation. A Mainnet referral payout policy must therefore define the qualifying Pi purchase event, reward currency, conversion rule (if any), caps, funding source, and reversal behavior before settlement is enabled.
- Its curation reward path must be retained as a debit/credit pair, with matching reference, counterparty, amount, and idempotency. No net issuance is allowed.
- Its payout and withdrawal implementation is explicitly outside the requested Mainnet scope and must remain disabled.

## Migration-history reconciliation

The live Mainnet migration history contains 127 rows. Only two rows are currently mapped to the known source manifest in the RUN684 plan; 125 remain unmatched. The latest observed unmatched row is version `20261211215020`, name `run679_mainnet_policy_index_cleanup`.

Do not use `supabase db push`, migration repair, or replay SQL until each live history row has been matched to its exact source SQL/hash and deployed commit. The RUN684 plan was refreshed in this branch to record the live 127/2/125 counts and the latest unmatched row.

## Implementation sequence

1. Reconcile all 127 Mainnet migration history rows to exact source hashes and deployed commits.
2. Prepare a Mainnet-only issuance guard first. Allow only approved daily-claim entries, and explicitly approved funded referral/curation entries with strict provenance. Deny all other positive earned credits by default.
3. Port daily claim schema/RPC with a UTC day lock, 48-hour retry policy, idempotency, atomic user/reserve legs, and race tests.
4. Implement referral attribution and reporting. Keep settlement disabled until the Pi subscription referral economics and funding policy are approved and implemented.
5. Implement curation reward claims and redistribution as a balance-funded debit/credit pair; verify zero-sum behavior and replay/concurrency safety.
6. Add premium service entitlement schema and map it to the verified Pi subscription/payment-intent lifecycle. Never trust client-supplied payment success.
7. Provision the private media bucket via the supported Supabase Storage API and validate ownership, signed upload/download, MIME/size limits, and orphan cleanup.
8. Keep Pi A2U, Pi withdrawals, GHC withdrawals, and any external payout worker disabled. Add explicit negative tests proving the disabled state.
9. Rehearse the complete ordered migration set on a disposable PostgreSQL 17 database, run Supabase advisors and app integration tests, then obtain a separate production execution approval.

## Acceptance gates

- Duplicate and concurrent daily claims never create duplicate credits.
- Positive GHC ledger writes fail closed unless they match a permitted, auditable source event.
- Referral rewards cannot be settled without a verified qualifying purchase and approved funding policy.
- Every curation redistribution has exactly one matching debit and credit for the same amount and reference.
- Pi transfers, Pi withdrawals, GHC withdrawals, and payout execution remain denied on Mainnet.
- Subscription entitlements are created/renewed only from server-verified Pi payment evidence.
- Media objects remain private; users can upload/download only media they own or are authorized to view.
- Mainnet migration history is fully reconciled and all candidate migrations pass disposable-database rehearsal before production rollout.

## Rehearsal environment availability

A disposable Supabase branch was requested for PostgreSQL 17 rehearsal after the quoted hourly cost was approved. Supabase rejected branch creation because development branching is supported only on the Pro plan or above. No branch was created and no ongoing branch charge was started. The existing Testnet project was left untouched; it is a live environment and is not a safe substitute for a disposable rehearsal database. Production DDL remains blocked until a safe disposable PostgreSQL 17 rehearsal environment is available.
