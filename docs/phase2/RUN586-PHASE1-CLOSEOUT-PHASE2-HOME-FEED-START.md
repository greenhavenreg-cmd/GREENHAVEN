# RUN586 — Phase 1 foundation closeout and Phase 2 Home/Feed start

**Package:** `gh-connect@0.338.224`  
**Parent:** RUN585 review candidate  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Status:** Phase 1 engineering foundation closeout; Phase 2 implementation started; release certification remains open.

## Phase 1 closeout

RUN586 closes the source-architecture foundation work with these evidence-backed outcomes:

- Full static source inventory covers 2,055 source files, 308 App Router entrypoints, 12 page files, 290 API handlers, 222 component files and six application stylesheets.
- The dependency resolver reports 3,977 local import edges and zero unresolved local imports.
- Two runtime cycles found in RUN585 have been removed using narrow dependency seams:
  - Economy notification persistence now publishes through `store-event-bridge.ts`; the optional in-memory store registers the sink. This removes the `store → request-notifications → notifications → store` runtime cycle.
  - Domain service registration now lives in `service-registry.ts`; the factory no longer imports the compatibility adapter. This removes the runtime cycle across the factory and domain modules.
- The audit distinguishes **zero executable runtime cycles** from one **type-coupled source component**. The remaining component is caused by explicit TypeScript type dependencies; it is not reported as a runtime import cycle and remains visible for future contract extraction.
- Client/server filename heuristics report zero suspects. This is not a substitute for bundler analysis or runtime proof.
- The non-literal dynamic import is in `scripts/test-pass40-feed-reconciliation.mjs`, a test harness, not a production route or screen.
- The design-system authority, semantic token API, foundation primitives, CSS cascade inventory and staged migration map are established.

### Phase 1 scope boundary

Phase 1's architecture and design-system foundation work is closed for the purpose of proceeding to Phase 2. This does **not** mean every legacy CSS selector has been migrated, nor does it certify a production build. Legacy stylesheet consolidation remains a controlled page-family migration, not a prerequisite for delaying all user-facing reconstruction.

The following release-certification gates remain open until run in the supported environment:

- Node.js `24.15.0` build, TypeScript typecheck and ESLint.
- Browser/device visual acceptance for light and dark themes, responsive widths, keyboard, reduced motion and forced-colors.
- Disposable-database negative tests for financial authorization and cross-account isolation.
- CI/GitHub and Vercel preview verification against the exact candidate commit.

## Phase 2 started — Home and Feed reconstruction

The mounted Home tab currently renders `EnhancedFeedScreen` from `components/ghc/app.tsx`. RUN586 begins the migration on that live surface rather than creating an unused parallel mock.

### First integrated implementation

- The live Home/Feed root opts into the canonical `[data-gh-foundation]` scope.
- The topic exploration, people-to-explore and communities-in-feed panels now use the canonical `FoundationCard` and `FoundationSectionHeading` primitives.
- Existing feed ranking, account-scoped preferences, visibility and moderation checks, feed loading/error states, composer, story rail, post interactions and pagination remain owned by their existing domains and components.
- No endpoint, database schema, financial authority or user data contract was changed for this Home/Feed adoption.

### Phase 2 workstreams

1. **Home information architecture:** establish a meaningful personalized Home landing composition above the feed without duplicating wallet, membership or notification authority.
2. **Feed hierarchy:** refine story rail, composer entry, filter modes, ranked feed, topic discovery, creator/community discovery and meaningful empty/loading/error states.
3. **Post-card system:** unify author identity, media, context, social proof, actions, accessibility and responsive behavior while preserving post visibility and moderation rules.
4. **Creation and publishing:** improve composer entry, draft recovery, media admission, upload progress and publish confirmation without weakening server-side validation.
5. **Relevance and control:** make ranking explanations, feed preferences, topic muting, hidden posts, saved posts and account switching coherent and truthful.
6. **Performance and resilience:** validate first content, pagination, media loading, offline states, reduced-data preferences and long-session memory behavior.
7. **Design-system migration:** continue migrating only the Home/Feed classes touched by each reconstructed surface; do not globally rewrite the cascade.

## RUN586 verification

- RUN585 full architecture audit: zero executable cycles; one explicit type-coupled component; zero unresolved local imports.
- RUN585 architecture checker: 17/17.
- RUN586 Phase 2 Home/Feed foundation checker: tracked separately in `scripts/check-run586-phase2-home-feed-foundation.mjs`.
- Earlier Phase 1 targeted gates remain recorded in the RUN578–RUN585 reports.
- Full `npm run verify:static`: **PASS** on the RUN586 source tree (full chain completed with exit code 0).

Build/typecheck/lint and browser/device acceptance are not claimed in this package because the extracted environment does not include installed dependencies and is pinned to Node 22 while the project requires Node 24.15.0.

## Release authority

RUN547 remains the accepted baseline. RUN586 is a source-only review candidate at package version `0.338.224`. No GitHub push, Vercel deployment, production database/provider mutation, secret rotation or scheduler activation is authorized or performed by this package.
