# RUN593 worklog — Phase 7 matching privacy boundary

Date: 2026-12-03  
Source: RUN592 (`0.338.224`)  
Candidate: RUN593 (`0.338.225`)  
Status: source-level Phase 7 hardening; review-only.

## Scope

Continued Phase 7 from the RUN592 discovery/matching kickoff. The first targeted gap addressed is the matching write boundary: the existing match signal route derived the actor from the authenticated session and rate-limited writes, but did not independently verify the durable block graph before persisting a like, pass or superlike.

## Change

- Added a server-side, durable lookup against `ghc_user_blocks` before `ghc_match_signal_upsert`.
- Checks both directions: actor blocks target and target blocks actor.
- If the block source is unavailable or malformed, the route returns `503 RELATIONSHIP_POLICY_UNAVAILABLE`; it does not write a signal.
- If either direction is blocked, the route returns `403 RELATIONSHIP_BLOCKED`; it does not write a signal.
- Responses are private and non-cacheable.
- Added a focused source gate and registered it in both `verify:static` and `prebuild:checks`; added `npm run audit:run593`.

## Verification boundary

The focused checker is intended to verify ordering, both block directions, fail-closed behavior and no-store responses. A passing source gate does not prove live database grants, query behavior, concurrent block/write race behavior, browser acceptance or Testnet database state. Those remain explicit acceptance work.

## Release and safety

No migration was added or applied. No Supabase data or policy was mutated. No Pi payment, wallet, reward, payout, Mainnet state, GitHub push or Vercel deployment was performed. RUN547 (`0.338.200`) remains the accepted baseline; RUN593 is a review-only candidate and is not production-certified.
