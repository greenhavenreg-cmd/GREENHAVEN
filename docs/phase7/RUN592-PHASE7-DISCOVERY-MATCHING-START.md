# RUN592 — Phase 7 discovery, matching, search and recommendations start

Date: 2026-12-03  
Source: RUN591 (`0.338.224`)  
Candidate: RUN592 (`0.338.224`)  
Status: Phase 7 started. Initial hardening covers authenticated search reliability and fail-closed source availability. Ranking/recommendation reconstruction remains a discovery and acceptance workstream.

## Source surfaces traced

- `app/api/social/people/discover/route.ts`: authenticated candidate discovery, durable discovery RPC, cursor validation, profile visibility projection, bounded public fields and no-store results.
- `app/api/social/search/route.ts`: people/posts/videos/creators search RPCs, category selection, public identity hydration and search response projection.
- `app/api/matching/signal/route.ts`: session-derived actor, target identity validation, durable match-signal RPC, mutual-interest check and deduplicated notification intent.
- `app/api/matching/inbox/route.ts`: bounded signal history, block filtering, fail-closed profile hydration and match-inbox privacy rules.
- `lib/discovery-ranking.ts` and `lib/discovery-features-engine.ts`: explainable client-side ordering signals and candidate filtering; raw scores are internal and must not be presented as compatibility guarantees.
- `lib/domains/discovery-domain.ts`, `lib/domains/matching-domain.ts` and their adapters: domain ownership and UI integration boundaries.
- `components/ghc/discovery-grid-screen.tsx`, `components/ghc/match-screen.tsx`, `components/ghc/matches-screen.tsx`, `components/ghc/global-search.tsx`: primary discovery, matching and search surfaces.

## RUN592 Phase 7 starter hardening

- Search now uses the durable fail-closed rate limiter instead of a process-local limiter.
- Search no longer suggests local discovery fallback when its authoritative social database is unavailable; it returns an explicit 503 unavailable state.
- If any requested search category RPC fails or returns an invalid source envelope, the whole search request returns `SEARCH_SOURCE_UNAVAILABLE` rather than silently presenting partial categories as a complete result.
- Authenticated search responses, including short-query and error responses, are private/no-store.

## Phase 7 engineering sequence

1. **Discovery eligibility and privacy:** verify profile visibility, discovery opt-in, block/mute, pending requests, previous passes, hidden fields and deletion/retention behavior in every candidate source.
2. **Search quality and integrity:** unify query normalization, category filters, pagination, source-health semantics, identity hydration and result deduplication.
3. **Matching lifecycle:** verify like/pass/superlike idempotency, mutual-match transitions, undo/expiry policy, notification dedupe and account-switch invalidation.
4. **Ranking and recommendations:** trace every feature, weight, freshness window and explanation; prohibit sensitive/private attributes, hidden location, wallet/economy data and unverified claims.
5. **Connection intent and graph:** reconcile follow, connection request, match, block, mute and professional collaboration semantics without duplicate or contradictory graph edges.
6. **Cross-surface discovery:** integrate people, posts, creators, communities, events, services and marketplace discovery with explicit source contracts and privacy filters.
7. **Quality and abuse controls:** evaluate spam, scraping, enumeration, manipulation, cold start, fairness, accessibility, latency and ranking regressions.

## Acceptance criteria

- Every candidate is eligible under current server-side visibility, block, mute and relationship policy.
- Search never reports a partial source failure as a complete empty result.
- Pagination is stable and deterministic under concurrent inserts and identity changes.
- Client-provided user IDs, scores, ranks and financial data never become authorization or ranking authority.
- Recommendation explanations are truthful, non-sensitive and not expressed as guaranteed compatibility percentages.
- Likes, passes, matches and notifications are idempotent and recoverable under retries.
- Two-account privacy tests and ranking quality/accessibility/performance evaluation pass before production acceptance.

## Release boundaries

No ranking-model rollout, production migration, remote service activation, GitHub push or Vercel deployment is performed by this candidate. RUN547 (`0.338.200`) remains the accepted baseline; RUN592 is review-only until explicit user approval.
