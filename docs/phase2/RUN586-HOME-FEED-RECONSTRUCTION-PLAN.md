# RUN586 — Home and Feed reconstruction plan

## Mounted surface and ownership

- Shell mount: `components/ghc/app.tsx` — the Home tab panel mounts `EnhancedFeedScreen`.
- Screen root: `components/ghc/enhanced-feed-screen.tsx`.
- Session/feed authority: `useGHCFeed()` from `contexts/ghc-context`; session identity remains sourced through `IdentityService` and account-scoped preference hydration.
- Ranking: `lib/feed-ranking-engine.ts` (`rankFeed`, hashtag and mention extraction).
- Domain contracts: `lib/domains/feed-domain.ts`, `lib/domains/post-domain.ts`, `lib/domains/social-graph-domain.ts`, and the shared domain service registry.
- Post and visibility support: `lib/social/*`, `lib/ownership.ts`, `lib/block-enforcement.ts`, `lib/mute-restrict-policy.ts` and existing moderation/reporting flows.
- Composer and drafts: `components/ghc/composer-prompt-bar.tsx`, `components/ghc/create-hub-sheet.tsx` and `lib/creator/post-drafts.ts`.
- Card and media: `components/ghc/enhanced-post-card.tsx`, `components/ghc/feed-components.tsx`, `components/ghc/media-lightbox.tsx` and `components/ghc/lazy-image.tsx`.
- Canonical presentation foundation: `components/ghc/design-system/primitives.tsx`, `lib/design-system/tokens.ts` and `app/gh-design-system.css`.

## Target composition

1. **Home overview:** concise personal context, one primary next action and a small number of authoritative status signals. Avoid invented balances, duplicate unread counts or local-only membership claims.
2. **Stories and creation:** visible, accessible story rail and low-friction composer entry with clear media and draft states.
3. **Feed navigation:** compact, keyboard-operable filter modes with active-filter summary and understandable ranking intent.
4. **Discovery modules:** topics, creators and communities derived from content the current member is allowed to see.
5. **Feed stream:** consistent post cards with clear authorship, content/media hierarchy, context, social proof and accessible actions.
6. **Lifecycle states:** explicit loading, offline, retryable failure, empty, all-caught-up, draft and pagination states.

## Invariants

- Server/API authorization remains authoritative; client visibility filters are presentation safeguards, not access control.
- Never use demo/seed posts as production filler unless the existing explicit demo policy permits them.
- Account-scoped preferences must not leak across identity changes.
- Ranking must not bypass privacy, blocks, mutes, moderation, hidden-post state or post visibility.
- Engagement actions remain idempotent and preserve truthful confirmation semantics.
- Preserve reduced-data, reduced-motion, keyboard, focus, touch-target and screen-reader behavior.
- Do not duplicate financial, membership, notification or marketplace authority inside Home cards.

## Sequence

- **2A — Composition and design tokens:** establish Home overview, feed page frame and section hierarchy on the canonical primitives.
- **2B — Post-card reconstruction:** unify post content, media, action rows and social context.
- **2C — Feed navigation and discovery:** refine story rail, filters, topic/creator/community modules and ranking explanation.
- **2D — Composer lifecycle:** connect drafts, uploads, cancellation, retries and publish truth.
- **2E — Performance and acceptance:** responsive, accessibility, offline, reduced-data, account-switch and long-session regression.

RUN586 starts 2A by migrating the live feed discovery panels to the foundation primitives. Each subsequent slice must add focused source checks and browser evidence before deleting legacy styles.
