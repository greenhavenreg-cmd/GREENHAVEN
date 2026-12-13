# RUN714 — GreenHaven UI / Layout / UX Transformation

**Status:** Phases 1–2 source-level UX pass prepared; full build/browser validation still outstanding. Jobs frontend ownership is not present as a distinct screen in the inspected source tree, so Jobs styling is staged behind a module boundary and is not claimed as a completed screen redesign.  
**Base:** RUN713 reconciled Testnet source candidate, 2026-12-13.  
**Strategy:** additive, non-destructive changes; preserve current route contracts, data authority, integrations, and financial safeguards.

## Visual direction derived from the supplied references

Use the references for clear hierarchy, prominent primary actions, restrained contrast, readable information groupings, and a strong mobile composition. Do not reproduce Faida branding, crypto-prediction mechanics, speculative-return claims, or ad overlays. GreenHaven's existing emerald/gold identity and established dark/pastel system remain canonical.

## Six coordinated two-module phases

1. **Marketplace + Community/Feed** — active now. Establish card rhythm, product/feed scanability, touch targets, keyboard focus, mobile spacing, restrained elevation, and reduced-motion behavior. Keep social reactions separate from quality voting and preserve seller, listing, cart, checkout, post, and comment logic.
2. **Wallet + Jobs** — clarity of balances/statuses, transaction history and confirmation states; job discovery, filtering, application progress and employer actions. No balance fabrication or real-money rail changes.
3. **Education + Events** — course/event discovery, schedule clarity, enrollment/registration progress, accessible media and empty/loading/error states.
4. **Transport & Logistics + Hospitality** — search/booking/quote flows, route/stay comparison, price/fee disclosure, availability and cancellation states. Do not claim a booking or quote until authoritative services confirm it.
5. **Intellectual Marketplace + Charity** — creator/IP presentation, licensing and rights disclosure; transparent fundraising goals, donation destination, receipt and impact evidence.
6. **GH Chat + OpenMind AI** — conversation organization, attachment/call states, privacy affordances, AI context/source cues, loading/error/retry states and clear distinction between generated content and verified records.

The phase list is a proposed execution order based on the 12 active service areas previously identified; validate exact route ownership against the current repository before each subsequent pair.

## First-pair changes in this candidate

- Added additive, scoped UI polish to `app/globals.css` for feed post surfaces and marketplace listing/purchase surfaces.
- Added focus-visible outlines and minimum control heights within the two target surfaces.
- Added mobile-specific spacing and reduced-motion safeguards.
- Added `data-gh-ux-phase="run714-marketplace"` to the existing Marketplace browse boundary without changing its children or data contracts.
- No API, database, migration, payment, wallet ledger, Pi authentication, or production configuration was changed.

## Validation status and release gate

Source edit checks should verify CSS braces and diff scope. This environment's prior RUN713 verification was blocked by the required Node 24 toolchain and missing installed TypeScript dependency; therefore this candidate must not be described as build-passing. Before pushing either branch: install from lockfile using the project's supported Node 24 version, run the existing static/type/lint/build/prebuild checks, review mobile and desktop screenshots, exercise authenticated marketplace and feed actions, and compare `main` independently. Do not copy the Testnet package wholesale to `main`; reconcile Mainnet-specific code and migrations separately.

## Research principles

- Apple Human Interface Guidelines: hierarchy, grouping, progressive disclosure, adaptability, user agency and recovery.
- MDN mobile accessibility: responsive layouts, usable touch controls, and efficient mobile input.
- Material Design accessibility: target sizing and spacing.

References: https://developer.apple.com/design/human-interface-guidelines/layout ; https://developer.apple.com/design/human-interface-guidelines/design-principles ; https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/Mobile ; https://m1.material.io/usability/accessibility.html


## RUN715 follow-up (2026-12-13)

- Strengthened Phase 1 marketplace/feed focus, spacing, restrained surfaces, mobile card treatment, and reduced-motion behavior.
- Added Phase 2 wallet presentation rules for card grouping, focus visibility, minimum control sizing, and visual differentiation of pending/failed/confirmed transaction states. These styles do not alter amounts, balance calculations, authorization, or payment execution.
- Added opt-in jobs surface styles scoped to `[data-gh-module="jobs"]` / `.gh-world-jobs`. Repository inspection did not identify a dedicated Jobs screen/component under `app`, `components`, or `features`; therefore no speculative Jobs route, fake listings, or nonfunctional application controls were introduced. Phase 2 is **not fully complete** until the actual Jobs UI entry point is located/implemented and validated.
- Validation performed: ZIP integrity; CSS brace balance; source-scope audit; no database, API, migration, Pi auth, ledger, or production-secret changes. Full TypeScript, lint, Node 24 production build, and authenticated browser tests remain release gates.


## RUN716 follow-up
Phase 2 wallet presentation remains in place, but Jobs has no dedicated screen in this archive and is not complete. Phase 3 styling hooks now cover existing Events discovery and a conditional Education boundary; Education is not complete until its real route/component is located. See `RUN716-PHASE2-CLOSEOUT-PHASE3-KICKOFF-2026-12-13.md`.
