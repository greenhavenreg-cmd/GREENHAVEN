# RUN677 — Mainnet user-experience elite upgrade

**Date:** 2026-12-11  
**Parent:** RUN676 Mainnet reconciled candidate  
**Scope:** user-facing visual system, presentation and responsive interaction polish  
**Database/API/auth/payment changes:** none  
**Release status:** source candidate; not production-certified

## Objective

Raise the quality and consistency of GreenHaven's user-facing experience through a coherent premium visual language. The target is a recognisable GreenHaven product identity with clear typography, calm emerald-and-gold accents, refined surfaces, strong navigation affordances, and consistent responsive behaviour. This is an original design direction, not a clone of Facebook, WhatsApp, TikTok, X/Twitter or Steemit.

## Thirty upgrades delivered

1. Refined typography hierarchy and reading rhythm.
2. Unified premium page-surface treatment.
3. Elevated card borders, radii and depth.
4. Restrained hover elevation and tactile feedback.
5. Feed column width, spacing and post separation.
6. Clearer composer entry surface.
7. Consistent post media corner treatment.
8. Translucent, legible section headers.
9. Premium bottom-navigation dock.
10. Stronger active-tab recognition.
11. Distinctive but restrained create action.
12. Richer profile cover treatment.
13. Clearer profile identity and stat hierarchy.
14. More legible profile section navigation.
15. Cleaner conversation-row spacing and hover state.
16. Improved message-bubble line-height and wrapping.
17. More distinct message composer surface.
18. Consistent community cards and directory tiles.
19. Better marketplace grid density and alignment.
20. Consistent marketplace listing card and image treatment.
21. Stronger, tabular product-price presentation.
22. Wallet and rewards balance emphasis without changing amounts or authority.
23. Refined achievement-card hierarchy.
24. Premium membership-plan panel treatment.
25. Calmer onboarding background and readable copy.
26. Consistent input typography and focus state.
27. Consistent button interaction feedback.
28. Unified status-chip and badge styling.
29. More polished dialogs, sheets and popovers.
30. Small-screen spacing, safe-area handling, reduced-motion and high-contrast refinements.

## Implementation

- Added `app/gh-experience-elite-run677.css` as a dedicated final visual layer after RUN675.
- Imported the layer once in `app/layout.tsx`.
- Added `scripts/check-run677-user-experience.mjs` and `npm run check:run677-user-experience`.
- Kept all existing domain components and navigation event handlers as the owners of behaviour.
- Preserved the existing wallet, reward, Pi payment and GHC execution boundaries. No financial flags, balances, claims, membership entitlements or transaction state were changed.
- No database migrations, Supabase writes, Vercel environment changes, GitHub pushes or deployments were performed.

## Validation

- RUN677 visual-system contract: 39/39.
- RUN673 five-section experience polish: 12/12.
- RUN674 product experience v2: 14/14.
- RUN675 premium system v3: 17/17.
- RUN676 Mainnet profile/overlay guard: 11/11.
- Project truth: 11/11.
- Migration source manifest: 276/276.
- CSS structural delimiter check: balanced braces and parentheses.

The checks above validate source contracts and integration ordering; they do not replace browser rendering or full application compilation. The current local runtime is Node 22.16.0 while the project requires Node 24.15.x, and the complete dependency-backed Next.js build, typecheck, lint and browser/device acceptance have not been certified. Visual comparison against competitors has not been independently benchmarked, so this run does not claim measured superiority over them.

## Acceptance gates still open

1. Run a clean dependency-backed build, typecheck and lint on Node 24.15.0.
2. Review light and dark themes at phone, tablet and desktop breakpoints.
3. Run Pi Browser and Android interaction/accessibility acceptance.
4. Verify feed, messages, community, marketplace, wallet and profile visual states with real account data.
5. Only after those gates, integrate into GitHub Mainnet and validate a new Vercel Production deployment.

RUN677 is a local source candidate layered on RUN676. It is not yet synchronised to GitHub `main` and is not deployed to Production.
