# Phase 2 — Pi Testnet RPC and reconciliation prototype

## Scope and separation

This prototype is isolated to Testnet. It does not change `main`, Production Vercel settings, Mainnet Supabase, Mainnet Pi credentials, or any payout/withdrawal rail.

- RPC endpoint is pinned to `https://rpc.testnet.minepi.com`.
- Expected network passphrase is `Pi Testnet`.
- `PI_TESTNET_RPC_URL` may only repeat that exact HTTPS origin; other hosts, paths, ports, credentials, query strings, and fragments are rejected.
- No secret is needed for read-only RPC calls. Never put a wallet seed or Pi Server API key in client code or Git.
- The existing Pi Platform API adapter is a separate control plane for server-side payment approval/completion. A successful Platform API response and a successful chain lookup are distinct pieces of evidence.

## Added prototype

- `lib/server/pi-testnet/rpc-adapter.ts`: JSON-RPC transport, bounded timeout, strict endpoint allowlist, network passphrase pinning, health inspection, transaction lookup.
- `lib/server/pi-testnet/event-reconciliation.ts`: deterministic pending/failed/verified decisions and stable event idempotency key.
- The prototype deliberately does not mutate orders, balances, payouts, or membership entitlements.

## Important verification boundary

The Pi RPC server is currently documented by Pi as a Testnet service. It exposes JSON-RPC and the documented health probe `getHealth`. This adapter additionally uses the Stellar RPC network identity and transaction lookup methods; validate their exact response shape against the live Pi Testnet RPC before enabling a worker. Unknown transaction states remain pending. A transaction is not business-settled merely because its hash exists: the caller must also bind it to the server-owned payment intent (owner, amount, currency, memo/metadata, provider payment ID) and confirm the Pi Platform payment's completed/verified state.

## Durable reconciliation is not yet enabled

The pure reconciliation decision function is a safe prototype, not a durable event indexer. Before operational activation, add a database-backed inbox with a unique key on (network, tx_hash, event_type), an append-only audit trail, retry/backoff scheduling, dead-letter handling, and an outbox transactionally coupled to the domain state change. Do not use process memory as the source of truth.

## Testnet environment

Configure only in the `greenhaven-testnet` Vercel Preview environment:

- `PI_TESTNET_RPC_URL=https://rpc.testnet.minepi.com`

Do not copy Testnet values into Production. The adapter intentionally has no Mainnet mode or configurable network passphrase.

## Acceptance gates

1. Verify `getNetwork` returns passphrase exactly `Pi Testnet`.
2. Verify `getHealth` is healthy; network mismatch or RPC outage fails closed.
3. Verify known successful, failed, missing, and pending transaction hashes against Pi Testnet.
4. Verify retries are idempotent using `piTestnetEventKey`.
5. Bind chain evidence to an independently fetched Pi Platform payment and a server-owned intent before any fulfilment.
6. Add persistent inbox/outbox storage and operational metrics before production use.
7. Keep all payment, payout, and membership side effects disabled until those gates pass.

## Evidence

Pi RPC announcement: https://minepi.com/blog/rpc-server/

Pi Platform API and payment lifecycle: https://developers.minepi.com/docs/api-reference/PlatformAPI

Pi payment verification guide: https://developers.minepi.com/docs/accept-payment/Payments
