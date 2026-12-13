# RUN730 — Pi A2U dual-network readiness and qualification update

**Candidate:** GreenHaven `0.338.283` / RUN729-derived source candidate  
**Date:** 2026-12-13  
**Operational target requested by owner:** more than ten (11) independently verified A2U payments on each network  
**Execution boundary:** source-only changes and read-only live inspection. No Pi payment, migration, wallet operation, deployment, GitHub write or environment change was performed.

## Decision

GreenHaven can continue preparing its Mainnet app and listing while keeping Testnet as the active A2U qualification environment. The Testnet evidence is closer to the owner's target than the qualification register alone showed. Mainnet A2U remains blocked until Pi approves the Mainnet outgoing wallet and a separate Mainnet A2U schema/release is reviewed.

The 11-payment target is recorded as the owner's operational target. It is **not** represented here as a universal published Pi listing rule. The existing project documentation records a five-payment/five-distinct-fully-KYC-passed-Pioneer criterion as Core Team guidance communicated to the owner. That narrower criterion and the 11-payment operating buffer are kept separate.

## Live environment checks

Both canonical Supabase projects were reachable and reported `ACTIVE_HEALTHY` on PostgreSQL 17:

- Testnet: `jhlsjnmfpakvibuuoygx` (`17.12.0.000`)
- Mainnet: `zvxymzwahfafeuyxvpzz` (`17.12.0.002`)

### Testnet evidence

Read-only aggregate queries against `gh_pi_earnings_payout_requests` found:

- 9 rows with `status='paid'`.
- All 9 have a provider payment ID, provider txid and `provider_verified_at`.
- All 9 receipts identify `direction=app_to_user` and `network=Pi Testnet`.
- All 9 have `transaction.verified=true`, A2U metadata with a payout request reference, txid matching the payout row and provider destination matching the stored recipient wallet address.
- The 9 records cover 5 distinct Pi app UIDs.

These are strong local receipt records. The separate qualification register currently contains **0** transaction records and **0** fully-passed KYC attestations. The app's qualification API independently calls Pi `getPayment` and requires a human operator to attest fully passed KYC after checking the official Pi KYC app. Therefore the 9 payout records are not automatically promoted into the qualification register and must not be described as already qualified.

There are 6 active Testnet wallet-authorization records. Five have a wallet address and address-verification timestamp; one active record has no address and no address-verification timestamp. This remains a pending/needs-review record; it is not safe to infer whose account it belongs to or to silently revoke or backfill it.

The Testnet qualification table currently has `UNIQUE(pi_app_uid)`, which allows only one qualification payment per attested Pioneer. That design prevents a clean 11-payment operational count when some Pioneers have received multiple legitimate payments. RUN730 therefore adds a **source-only proposal** that preserves unique provider payment IDs and txids, preserves the five-distinct-KYC-passed-recipient baseline, and allows multiple independently verified payments per attested recipient.

### Mainnet evidence and gate

Mainnet does not currently have the Testnet A2U qualification register, `gh_pi_wallet_authorizations`, `gh_pi_a2u_executions`, or `gh_pi_earnings_payout_requests` tables in the public schema. The `gh_pi_wallet_authorization_get(text)` and `gh_financial_release_stale_holds(integer,boolean,integer)` RPCs are also absent, the `gh-media` storage bucket is absent, and `pg_cron`/`pg_net` are not installed (both are present on Testnet). No Mainnet A2U qualification records were found. Mainnet A2U is deliberately fail-closed in the source release contract.

The 11-payment Mainnet target cannot start until:

1. Pi approves the Mainnet app's Outgoing Wallet.
2. A separately reviewed Mainnet wallet-authorization and A2U execution implementation is prepared; Testnet-only migrations must not be copied or applied to Mainnet.
3. All Mainnet migration source/provenance and security dependencies are reconciled.
4. Disposable PostgreSQL 17 migration, RLS/ACL, concurrency, recovery and duplicate-payment acceptance passes.
5. The owner explicitly approves the Mainnet activation after evidence review.

Testnet payments never count toward Mainnet, and Mainnet payments never count toward Testnet.

## Source changes in this candidate

- `config/pi-a2u-dual-network-target.json` records the owner's 11-per-network target and hard Mainnet gates.
- `supabase/proposals/20261213_run730_a2u_qualification_multi_payment_target.sql` removes only the one-payment-per-recipient unique constraint from the Testnet qualification table; provider payment ID, txid, KYC recipient FK, Testnet network, A2U direction, verification booleans, private RLS and service-role-only RPCs remain enforced.
- `supabase/tests/run730_a2u_multi_payment_qualification_acceptance.sql` provides structural PostgreSQL acceptance assertions for the proposal.
- The operator UI distinguishes the five-recipient Core Team evidence baseline from the 11-payment GreenHaven operating target.
- `scripts/check-run730-pi-a2u-dual-network-readiness.mjs` checks the network separation and fail-closed conditions and is wired into static/prebuild checks.

The proposal is intentionally outside `supabase/migrations/`. It has not been applied to either live database and requires a disposable PostgreSQL 17 rehearsal before Testnet approval.

## Remaining external/operator actions

- An authorized operator must independently check each recipient's fully passed KYC status in the official Pi KYC app, then attest it using a non-sensitive evidence reference. Never store identity documents or KYC screenshots.
- The 9 existing Testnet payment IDs/txids must be individually re-read from Pi through the qualification endpoint after the relevant recipients have been attested. No payment is created by this process.
- Two additional genuine Testnet A2U settlements are needed to reach the owner's 11-payment operational target, assuming all 9 existing receipts pass independent Pi `getPayment` verification and KYC rules.
- Mainnet A2U requires Pi Outgoing Wallet approval and a separate implementation; no Mainnet payout flag should be enabled in advance.
- Vercel deployment logs were not available through the current connected tools. The Vercel connection must be completed before a Vercel deployment/auth-log audit can be claimed.
- The project requires Node `24.15.0`; this workspace has Node `22.16.0`. Full typecheck, lint, production build and PG17 integration acceptance remain outstanding.

## GitHub and deployment alignment

The connected GitHub repository is `greenhavenreg-cmd/GREENHAVEN`. Its current `main` branch is at `54aaed7e01c2b70c1720c0b40270eb42597ccaa9` and reports package version `0.338.271`; the `testnet` branch is at `ebc2ac78c7ce4fabd0f86eebb11d79bd409ee82e` and reports package version `0.338.283`. The `main` branch is not protected and has no required status checks. The current source candidate is based on the newer Testnet line; a direct push or force-push to `main` would bypass review and CI and may discard main-only history. No GitHub write was made.

The Vercel integration is not connected for this run, so the current production/preview deployment state, effective environment variables and Vercel-to-GitHub repository mapping could not be verified. A Vercel connection is required before a deployment-log or environment audit can be claimed.

## No external changes

No Testnet or Mainnet SQL was applied. No wallet was authorized, no Pi payment was created or submitted, no transaction was counted in the qualification register, no GitHub branch was changed, and no Vercel deployment or secret was changed.
