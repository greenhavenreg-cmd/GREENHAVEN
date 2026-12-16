# RUN735 Mainnet Daily Claim Eligibility Repair

- Migration: `supabase/migrations-mainnet/20261215090000_run735_mainnet_daily_claim_identity_eligibility.sql`
- Classification: `MAINNET_ONLY`
- Mainnet Supabase project: `zvxymzwahfafeuyxvpzz`
- Applied migration record: `20261214231038 / run735_daily_claim_identity_eligibility`
- Status: `APPLIED_MAINNET_DO_NOT_REPLAY`

## Change

The Daily Claim v1.2 RPC now uses `gh_pi_identities.onboarding_completed` as the canonical onboarding authority. It no longer requires the non-blocking social-profile projection to be present and onboarded before a reward can be claimed.

The migration preserves the economic safety checks:
- verification must not be explicitly false;
- suspended accounts remain ineligible;
- suspected duplicate accounts remain ineligible;
- atomic ledger issuance, same-day idempotency, and the 48-hour pending hold remain unchanged.

It also repairs only the safe projection direction: an identity already confirmed as onboarded may set its corresponding profile projection to onboarded. It does not mark incomplete identities as onboarded, clear restrictions, or issue reward credits.

## Environment boundary

This migration is Mainnet-only. Do not copy it into `supabase/migrations`, Testnet migration streams, or a Testnet project. The Testnet database and migration history must be reconciled independently before any separate Testnet change is considered.
