# RUN582 — Financial API Boundary Audit

**Baseline:** shared source release / `gh-connect@0.338.271` (RUN690).
**Scope:** six high-risk wallet, withdrawal, reward and payment handlers.
**Method:** source-level contract assertions. This is not a penetration test, SQL/RLS audit, provider sandbox test, or proof of deployed configuration.

| Handler | Guardrail | Result |
|---|---|---|
| GHC withdrawal request | session identity | PASS |
| GHC withdrawal request | fail-closed durable rate limit | PASS |
| GHC withdrawal request | bounded request body | PASS |
| GHC withdrawal request | client idempotency key | PASS |
| GHC withdrawal request | server-owned user binding | PASS |
| GHC withdrawal request | withdrawal feature kill switch | PASS |
| Pi earnings payout request | session identity | PASS |
| Pi earnings payout request | fail-closed durable rate limit | PASS |
| Pi earnings payout request | bounded request body | PASS |
| Pi earnings payout request | server-side PIN proof | PASS |
| Pi earnings payout request | wallet payout authorization | PASS |
| Pi earnings payout request | testnet-only payout gate with explicit request and execution flags | PASS |
| Pi earnings payout request | stable idempotency key | PASS |
| Pending reward claim | session identity | PASS |
| Pending reward claim | fail-closed durable rate limit | PASS |
| Pending reward claim | bounded request body | PASS |
| Pending reward claim | client amount ignored | PASS |
| Pending reward claim | user identity server-derived | PASS |
| Pi payment completion | session identity | PASS |
| Pi payment completion | fail-closed durable rate limit | PASS |
| Pi payment completion | bounded request body | PASS |
| Pi payment completion | intent ownership check | PASS |
| Pi payment completion | provider-side payment verification | PASS |
| Pi payment completion | actor-bound state transition | PASS |
| Wallet summary | session identity | PASS |
| Wallet summary | fail-closed durable rate limit | PASS |
| Wallet summary | server ledger snapshot RPC | PASS |
| Wallet summary | authenticated user ID passed to snapshot | PASS |
| Wallet summary | no-store response policy | PASS |
| Pi cashback claim | session identity | PASS |
| Pi cashback claim | fail-closed durable rate limit | PASS |
| Pi cashback claim | wallet payout authorization | PASS |
| Pi cashback claim | user-bound database RPC | PASS |
| Pi cashback claim | idempotent settlement handling | PASS |

**Guardrails present:** 34/34.

## Interpretation

- PASS means the expected source-level control marker is present in the inspected handler.
- A missing marker is a manual-review item, not automatic proof of vulnerability.
- This audit does not inspect the implementation internals of shared auth, rate-limit, PIN, wallet-authorization, provider, or RPC helpers.
- Database function bodies, RLS policies, grants, service-role exposure, migration deployment state, and real payment lifecycle behavior require separate inspection and integration tests.
