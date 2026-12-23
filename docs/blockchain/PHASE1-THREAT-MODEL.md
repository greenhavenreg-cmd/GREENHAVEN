# GreenHaven Blockchain Integration — Phase 1 Threat Model

**Environment:** TESTNET  
**Branch:** `testnet`  
**Date:** 2026-12-23

## Assets
- Pi payment and transaction references.
- Supabase user identity, payment intents, orders and ledger rows.
- Testnet/Mainnet RPC endpoints and network identities.
- Contract IDs, ABI/interface versions and deployment provenance.
- Signing keys, API credentials, webhook secrets and service-role keys.
- Marketplace inventory, escrow state, subscription entitlements and dispute decisions.
- Private messages, profile information, media and community records.

## Trust boundaries
1. Browser ↔ GreenHaven API: untrusted inputs; authentication, authorization, validation, rate limiting and CSRF/origin policy apply.
2. GreenHaven API ↔ Supabase: service-role access is server-only; RLS and least privilege remain mandatory.
3. GreenHaven server ↔ Pi Platform/RPC: external dependency; authenticate requests, verify network identity, bound timeouts and independently reconcile.
4. Chain events ↔ internal state: treat incoming events as untrusted until source, network, contract, transaction and event identity are verified.
5. Testnet ↔ Mainnet: hard security boundary; no shared secrets, contract IDs, DB credentials, buckets or deployment configuration.

## Abuse cases
- Client submits a forged transaction hash or claims a payment is complete.
- Testnet transaction or contract ID is replayed against Mainnet.
- Duplicate event delivery grants an entitlement twice.
- Reorg or delayed confirmation causes premature fulfillment.
- Seller and buyer collude or submit fabricated delivery evidence.
- Dispute operator abuses privileged release/refund capability.
- RPC endpoint is misconfigured, compromised, unavailable or returns stale data.
- Compromised deployment secret signs unauthorized transactions.
- Public ledger data reveals user behavior or links private identities.
- Contract bug locks funds or permits unauthorized release.
- Database commit succeeds while chain submission fails, or vice versa.

## Mandatory mitigations
- Derive network and contract registry only from validated server environment.
- Verify network identity on adapter startup and before signing/submission.
- Require transaction finality policy appropriate to Pi and the exact operation.
- Use unique idempotency keys and database uniqueness constraints.
- Implement durable outbox/inbox, retry policy, dead-letter queue and reconciliation.
- Model pending, submitted, confirmed, failed, disputed, refunded and released states explicitly.
- Keep signing authority isolated, least-privileged and dual-controlled.
- Use pause/incident controls with audited access; emergency pause cannot be an unreviewed fund seizure mechanism.
- Keep all private data and raw content off-chain.
- Require independent contract audit and reproducible deployment evidence before Mainnet.

## Security test cases
- Wrong network, wrong contract, unknown contract version.
- Replayed tx hash, duplicate event ID, duplicate payment callback.
- RPC timeout, rate limit, stale response, malformed response, outage.
- Process crash between database commit and chain submission.
- Process crash after chain submission but before event persistence.
- Confirmation delayed or transaction fails.
- User A attempts to read or mutate User B's intent/order/escrow.
- Seller attempts release without required buyer/delivery/dispute condition.
- Mainnet config contains Testnet RPC/contract/key; Testnet config contains Mainnet RPC/contract/key.
- Browser bundle contains private key, privileged API key or service-role credential.
- Event payload includes unexpected metadata or oversized input.
- Database reconciliation detects chain/database amount, owner or status mismatch.

## Residual risks requiring external evidence
- Exact Pi RPC network identity/finality semantics and supported contract interface.
- Pi platform payment API and RPC consistency guarantees.
- Deployed Supabase RLS and database constraints on each environment.
- Contract compiler/toolchain, deployed bytecode and independent audit.
- Key custody, operator access, incident response and business/legal requirements.

No threat model can be marked fully mitigated until test evidence and deployment configuration have been inspected.
