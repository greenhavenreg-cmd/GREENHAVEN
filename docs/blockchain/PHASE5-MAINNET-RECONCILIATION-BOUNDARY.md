# Mainnet reconciliation boundary — Phase 5 companion record

## Mainnet is not the Phase 5 execution environment

Phase 5 governance, reputation and creator-integrity experiments are Testnet-only. This companion record exists solely to support later branch reconciliation and review traceability.

Mainnet must not receive:
- Pi Testnet RPC URLs, passphrases, API credentials or sandbox settings;
- Testnet contract addresses, deployed identifiers or network-specific fixtures;
- Testnet feature flags enabled by default, test voters, test attestations or test reputation records;
- Testnet Supabase project identifiers, service-role keys or storage configuration.

## Stable integration boundaries for future reconciliation

Any future production implementation must be designed as a separately reviewed domain service with:
- explicit environment identity validated server-side;
- distinct Mainnet and Testnet configuration namespaces and secret stores;
- no fallback from a missing Mainnet value to a Testnet value;
- durable append-only audit records, unique idempotency keys and atomic transitions;
- explicit data classification and retention for evidence and reputation events;
- no use of experimental reputation as payment, payout, entitlement, dispute or account-access authority;
- feature-by-feature rollout approval and rollback procedures.

## Current release posture

This document changes no Mainnet runtime code, schema, environment variables, secrets, contract addresses, Vercel settings or financial controls. It does not resolve the independent Mainnet migration reconciliation gate or authorize deployment. Mainnet payouts and withdrawals remain fail-closed pending their separate approval.
