# RUN648 — Marketplace buyer/seller relationship architecture

## Implemented
- Added durable `gh_marketplace_seller_follows` with a composite buyer/seller primary key, self-follow constraint, seller lookup index, RLS enabled, direct client table privileges revoked, and a deny-all client policy.
- Added service-role-only RPCs for idempotent follow/unfollow, follow status and bounded following-list reads.
- The database mutation serializes the buyer/seller pair with an advisory transaction lock and verifies that the target has an active or paused marketplace listing.
- Added authenticated `GET/POST/DELETE /api/marketplace/sellers/follow`; follower identity always comes from the resolved session, never the request body. Reads and writes use bounded payloads, fail-closed rate limiting, bounded RPC timeouts and private no-store responses.
- Added a listing-detail Follow seller control for non-owners. It reads durable status, supports explicit follow/unfollow, exposes follower count, aborts stale reads, and reports unavailable state rather than silently showing a false empty/unfollowed state.
- Added a bounded following-list API response for future buyer storefront subscriptions and discovery surfaces.
- Added durable listing Q&A linked to canonical listings, with buyer/listing/idempotency uniqueness, bounded question and answer text, seller-only answers, listing/question binding, and idempotent replay behavior.
- Added authenticated listing question read/create and seller answer endpoints with fail-closed rate limits, bounded request bodies, session-derived identities, bounded RPC timeouts and private no-store responses.
- Added listing-detail Q&A UI: buyers can ask, sellers can answer, and outages are explicit with retry rather than presented as an empty discussion. Public listing Q&A is kept separate from private order conversations.

## Preserved
- Follow relationships do not grant purchase, messaging, payout, seller verification or account permissions.
- Existing authoritative listing, stock reservation, order, payment, commission, refund, dispute and seller payout paths are unchanged.
- GHC and PI remain separate payment rails; no transaction fee or commission rate changed.
- No migration was applied, no remote Supabase data changed, and no GitHub push or Vercel deployment occurred.

## Validation
- RUN648 marketplace relationship and Q&A assertions: 39/39 passed.
- Migration source manifest: 270/270 synchronized; new migration is REVIEW_REQUIRED.
- Existing marketplace proceeds: 11/11; atomic transitions gate: passed; fulfilment contracts: 28/28; maturity: 10/10; commerce reliability: 12/12; independent marketplace/community audit: 42/42; RUN647 economic operations: 22/22.
- Phase 9 marketplace transformation check initially detected stale release truth; source-of-truth docs were updated to RUN648 and this gate is rerun before packaging.
- Supabase CLI is not installed in the available environment, so migration creation via CLI and live PostgreSQL rehearsal could not be performed. Migration remains review-gated.
- Full Node 24.15.x dependency-aware typecheck/build and live browser/mobile/Pi Browser acceptance remain outstanding. Available Node is 22.16.0 and dependencies are not installed.
