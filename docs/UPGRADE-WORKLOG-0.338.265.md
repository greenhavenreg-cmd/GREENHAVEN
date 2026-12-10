# RUN653 — Remaining service event wiring and retry-safe notification recovery

**Version:** `0.338.265`  
**Date:** 2026-12-07  
**Base:** RUN652 (`0.338.264`)  
**Status:** source-only review candidate; not production-certified

## Implementation

RUN653 extends the notification integration from marketplace and connections into the remaining verified service events without introducing a new financial authority or database schema.

- **Community invitations:** after `gh_community_invitation_create` confirms the durable invitation, the invitee receives a community invitation notice. The recipient is the validated invitee and the dedupe key uses the canonical invitation ID.
- **Community chat membership review:** after the community RPC authorizes and commits an owner review, the applicant receives an approved/declined notice. No notification is sent for failed or unauthorized review attempts.
- **GH Chat:** retained the existing durable append → member-notification sequence. Local optimistic messages and idempotent duplicate sends do not trigger an extra fan-out. Group-conversation invitation fan-out now runs only when the group RPC confirms the complete unique invitee set; each recipient has a conversation-scoped dedupe key.
- **Wallet / GHC transfers:** retained the existing atomic transfer RPC → two-sided GHC notification flow. Both notifications remain keyed to the authoritative transfer reference; no UI balance is used as evidence.
- **GHC rewards:** claim notifications are emitted only after the claim RPC or authoritative memory-store claim returns a transaction ID. Stable transaction-based dedupe supports safe replay after a notification outage.
- **Membership:** activation notices are emitted only after the verified Pi intent grants an entitlement, or after the atomic GHC purchase and authoritative entitlement read succeed. The operator renewal workflow also emits a notice only after its verified-intent renewal commits. An already-active first-party GHC/PI membership retry reuses its stored purchase reference to repair a missed notification without charging again; external/admin entitlements are excluded. PI and GHC source identifiers remain distinct.
- **Pi payment lifecycle:** retained the existing `notifyVerifiedPaymentIntent` path, which is reached only after provider verification and durable intent completion. Membership activation remains a separate entitlement confirmation.
- **Cross-module notification recovery:** notification writes are idempotently keyed to canonical invitation, transaction, purchase, or intent references. Replaying the same successful domain operation can repair a missed notification without creating duplicates. This is best-effort replay recovery, **not** a new transactional outbox or guaranteed background retry worker; no generic durable outbox is claimed or added.

## Financial and authorization boundaries

- No notification can create, approve, complete, settle, reverse, or refund a payment.
- No notification can credit GHC, PI, cashback, rewards, wallet balances, or membership benefits.
- Financial notification copy and references are derived only after the server's authoritative operation succeeds.
- Existing PI payment verification, Testnet/Mainnet fences, consent requirements, payout execution gates, and asset separation are unchanged.
- Notification delivery failure is reported separately and never misrepresented as a rollback of a committed domain transaction.
- A prebuild audit exposed eight marketplace-operations buttons without explicit `type="button"`; all were corrected to prevent accidental form submission.
- No migration was added or applied; no Supabase data or schema was changed.

## Validation

- RUN653 service-event static checks: **16/16**.
- RUN652 marketplace notification checks: 17/17.
- RUN651 cross-service workflow checks: 20/20.
- RUN649 marketplace review checks: 38/38.
- Full dependency-backed TypeScript, ESLint, Next.js production build, live Supabase/PostgreSQL acceptance, multi-account browser E2E, Pi Browser and Android tests were not run in this environment.

## Release truth

RUN547 (`0.338.200`) remains the accepted baseline. RUN653 (`0.338.265`) is a source-only review candidate derived from RUN652. No GitHub push, Vercel deployment, Supabase migration, or production mutation was performed.
