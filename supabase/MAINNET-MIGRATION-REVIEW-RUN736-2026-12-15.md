# RUN736 Mainnet Daily Claim Response Contract Repair

- Migration: `supabase/migrations-mainnet/20261215093000_run736_mainnet_daily_claim_pending_response_contract.sql`
- Classification: `MAINNET_ONLY`
- Mainnet Supabase project: `zvxymzwahfafeuyxvpzz`
- Applied migration record: `run736_daily_claim_pending_response_contract`
- Status: `APPLIED_MAINNET_DO_NOT_REPLAY`

## Change

The atomic Daily Claim v1.2 RPC now includes `pending: true` and `redeemableAt` in the first-claim success response. The API route requires these fields before reporting a successful claim because daily rewards remain pending for 48 hours.

The change preserves the existing transaction metadata, user/reserve split, streak locking, idempotency and ledger atomicity.

## Validation

A rollback-isolated PostgreSQL smoke test exercised:
- first claim and the pending/redeemable response contract;
- same-day retry returning idempotent success;
- next-day streak progression;
- missed-day reset to cycle day one;
- matured 48-hour pending-credit redemption;
- same-hold redemption retry returning idempotent success;
- early redemption rejection before the 48-hour boundary.

The claim test deliberately rolled back its synthetic Pi identity, claim ledger rows, reserve rows and streak state. The redemption test deliberately rolled back its synthetic pending/posted ledger rows. Postflight confirmed zero test identities, ledger entries or streak rows remain.

## Environment boundary

Mainnet-only. Do not copy this migration into the shared Testnet migration stream or apply it to Testnet.
