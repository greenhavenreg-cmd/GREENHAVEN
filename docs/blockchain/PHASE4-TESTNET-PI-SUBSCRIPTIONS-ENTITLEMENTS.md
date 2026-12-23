# Phase 4 — Pi Testnet subscription and membership-entitlement integration

## Existing integration retained

GreenHaven Premium is a separate service subscription, not a VIP/VVIP membership tier. The Testnet Pi SDK flow subscribes to registered service 631 and polls the SmartContract transaction result. The server verification endpoint authenticates the GreenHaven user, applies a fail-closed durable rate limit, bounds request bodies, fetches transaction and operation evidence from the fixed Pi Testnet Horizon host, and records the wallet-bound subscription in the durable Premium subscription table.

The unified entitlement resolver adds only allowlisted Premium service keys to the existing server-authoritative Free/VIP/VVIP membership snapshot. Expired or unavailable Premium does not erase or downgrade the underlying membership. A failed subscription-store read fails closed for Premium.

## Hardening added in this phase

- Extracts a pure server verification policy and requires the Horizon transaction hash to equal the requested hash.
- Requires successful transaction status, exact source wallet match, exact subscribe function, exact registered service 631 and the configured contract identifier.
- Rejects malformed hashes/wallets, wrong service/contract/function and stale/future transaction timestamps.
- Adds regression coverage for valid proofs and common transaction-substitution/replay/mismatch cases.
- Keeps the RPC endpoint hardcoded to Pi Testnet; no environment variable fallback to Mainnet is permitted.

## Billing and entitlement semantics

- The first subscription creates a one-day trial only after server verification.
- The code does not invent a paid renewal or extend membership based on a client callback.
- Paid renewals require a separately verified provider event/transaction before the subscription period can be extended.
- Premium service entitlements are additive and separate from VIP/VVIP membership.
- Client UI is Pi Browser gated and Testnet-only for this service; Mainnet financial settings are not changed.

## Operational requirements before production use

The database migration adding `wallet_address` and the existing RUN702 schema/RLS guard must be applied and verified on the dedicated Testnet Supabase project. Confirm the provider-payment uniqueness constraint and duplicate history before enabling concurrent subscription verification. Run the project CI, TypeScript, lint, production build and Pi Testnet end-to-end test. No Mainnet migration or deployment is authorized by this phase.

## Explicit exclusions

No Mainnet RPC URL, credentials, contract address, service ID or Supabase project is used. No payout, withdrawal, GHC balance mutation, membership-tier grant, or Mainnet release gate is changed.
