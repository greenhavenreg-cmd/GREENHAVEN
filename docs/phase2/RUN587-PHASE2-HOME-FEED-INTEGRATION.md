# RUN587 — Phase 2 Home/Feed integration increment

Date: 2026-12-03  
Package lineage: `0.338.224` review candidate; RUN547 remains the accepted baseline.

## Scope

RUN587 continues the mounted `EnhancedFeedScreen` reconstruction without replacing its established domain services. It advances the shared presentation contract in two places:

- `ComposerPromptBar` now uses the canonical `FoundationCard` primitive inside an explicit, opt-in `data-gh-foundation="composer"` boundary. Existing create/photo/video/story events, audience-selection handoff, and focus-composer event subscription are unchanged.
- `EnhancedPostCard` opts into the canonical foundation surface tokens only when `surface="feed"`. Profile and community post cards retain their existing styling pending their own migration pass.
- `app/gh-design-system.css` maps the feed post surface radius, border and elevation to semantic tokens. This is scoped to the feed; it does not globally restyle legacy surfaces.

## Preserved ownership

Feed data and ranking remain in `useGHCFeed`, `rankFeed`, and the existing social/feed services. Account-scoped preferences, hidden posts, topic mutes, privacy/visibility, moderation, save/share, and post mutation callbacks remain owned by their current domain contracts. The composer remains a launch surface; the create hub owns post construction and publish semantics.

## Phase 2 work remaining

1. Reconstruct the Home information hierarchy and above-the-fold prioritization.
2. Consolidate post header, content, media gallery, special post bodies and action bar into a documented visual contract.
3. Review feed density and responsive behavior at narrow mobile, tablet and desktop widths.
4. Validate empty, loading, offline, stale, error, saved, filtered and personalized states.
5. Run performance and accessibility acceptance, including media loading, long-feed rendering and keyboard/screen-reader paths.
6. Complete browser/device visual acceptance before calling Phase 2 complete.

## Validation boundary

This increment is source-level and focused-gate validated. It is not a production build, live feed test, browser/device acceptance or deployment certification. The package version remains `0.338.224`; RUN587 is review-only.
