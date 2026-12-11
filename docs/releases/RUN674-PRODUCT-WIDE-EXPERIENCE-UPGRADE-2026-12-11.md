# RUN674 — Product-wide experience upgrade

**Release candidate:** `0.338.269` (unchanged; release contracts pin this version)  
**Scope:** user-facing presentation, icon semantics, motion, interaction feedback and reward comprehension.  
**Safety:** no database migration, reward-rule change, wallet mutation, Pi payment change, payout enablement, or server authority change.

## 50 implemented experience refinements

### Feed and discovery (1–8)
1. Standardized feed spacing with responsive gutters.
2. Added feed scroll-position guidance for anchored navigation.
3. Removed tap-highlight noise from interactive feed controls.
4. Added visible keyboard focus for feed actions.
5. Added calm card-border feedback on keyboard interaction.
6. Clarified selected filter/action states with a restrained inset ring.
7. Added a neutral image loading surface.
8. Improved live-status wrapping and input accent consistency.

### Profiles and identity (9–15)
9. Isolated the identity hero stacking context.
10. Improved identity heading tracking and text balance.
11. Added scroll offsets for profile section anchors.
12. Ensured cover imagery crops predictably.
13. Added subtle verified-signal depth without changing verification state.
14. Added visible focus treatment for profile controls.
15. Removed tab-strip scrollbar noise and clarified selected-tab underline.

### Messaging (16–22)
16. Added keyboard focus treatment to inbox and thread actions.
17. Added subtle conversation-row hover/focus transitions.
18. Kept unread indicators numerically stable.
19. Stabilized message-log scrolling and contained overscroll.
20. Improved composer line height.
21. Prevented delivery-state labels from wrapping awkwardly.
22. Improved live announcement wrapping for long status messages.

### Communities (23–28)
23. Added visible focus for community actions.
24. Added subtle card hover/focus transitions.
25. Reduced tab-strip scrollbar clutter.
26. Clarified selected community filters.
27. Balanced community heading wrapping.
28. Stabilized role/count numerals.

### Marketplace (29–35)
29. Added visible focus to shopping and seller actions.
30. Added restrained listing-card hover feedback.
31. Improved price numeral alignment.
32. Added a neutral product-image loading surface.
33. Kept trust indicators on one readable line.
34. Reduced toolbar scrollbar clutter.
35. Prevented form controls from forcing horizontal overflow.

### Rewards, missions and earning comprehension (36–45)
36. Added a clearer, elevated balance-summary surface.
37. Aligned balance-summary status content consistently.
38. Reserved readable space for asynchronous wallet status.
39. Improved numeric figure alignment in reward balances.
40. Added a restrained visual rail to the recommended next action.
41. Added elevated recommended-mission treatment.
42. Distinguished server-completed missions from in-progress states.
43. Added smoother progress-bar movement.
44. Added a premium milestone treatment to server-unlocked achievements.
45. Applied consistent premium elevation to the daily-claim dialog.

### Accessibility and motion (46–50)
46. Added high-visibility focus rings across the six principal surfaces.
47. Limited hover lift to devices that genuinely support hover.
48. Respected reduced-motion preferences across the product surfaces.
49. Kept transitions short and purposeful rather than adding looping animations.
50. Kept reward and achievement presentation tied to existing server-confirmed state; no decorative animation can imply an unconfirmed credit.

## Context-aware mission icons

Challenge icons now map to the mission type: profile, community, post, comment, connection, marketplace, with a target fallback. Achievement icons map to canonical milestone types (profile, community, helpful contribution, seller trust, creator, early member, mentor, top contributor, marketplace, first post, and verification). Unlocked achievements now show their canonical rarity and unlock date. These fields come from the existing canonical achievement definition and server-confirmed unlock timestamp; no new unlocks or rewards are manufactured.

## Research principles applied

- Gamification should make meaningful user goals and progress clearer, not turn the product into a points chase. <https://www.originux.com/resources/blog/gamification-in-ux-best-practices-and-examples/>
- Rewards should be autonomy-supportive and tied to valued behaviours rather than pressure or shallow proxies. <https://selfdeterminationtheory.org/wp-content/uploads/2021/09/2021_Peters_WellBeingSupportiveDesign.pdf>
- Product gamification should be transparent, optional where comparative, proportionate, accessible and respectful of breaks. <https://www.cidcreative.com/insights/gamification-in-ux-boosting-engagement-game-mechanics/>

## Verification and release boundaries

The focused RUN674 contract checks the six surface styles, reward semantic hooks, challenge icon mapping, reduced motion, hover capability, focus visibility, and absence of client-side reward/balance mutation. The project remains a source candidate until full dependency installation, Node 24 build/typecheck/lint, browser visual acceptance, and the production environment gates pass.

### Focused verification completed

- RUN674 focused experience contract: **14/14 passed**.
- RUN673 five-surface regression contract: **12/12 passed**.
- RUN663 experience-quality contract: **19/19 passed**.
- RUN558 rewards deep-hardening contract: **73/73 passed**.
- RUN549 feed/community hardening: **12/12 passed**.
- RUN545 messaging production contract: **37/37 passed**.
- RUN557 profile/community production hardening: **61/61 passed**.
- RUN617 Community visual system and RUN620 Community/Profile UX passed.
- RUN639 messaging interactions: **27/27 passed**.
- RUN648 marketplace relationships: **39/39 passed**.
- RUN649 marketplace reviews: **38/38 passed**.
- RUN650 marketplace negotiation/protection: **67/67 passed**.
- RUN646 economic overview: **29/29 passed**.
- RUN645 economic integrity: **21/21 passed**.
- RUN461 reward-claim response integrity: **21/21 passed**.
- RUN657 payout execution defaults: **7/7 passed**.
- RUN671 Mainnet profile guard: **10/10 passed**.
- Release hygiene: **17/17 passed**.
- JSX safety: **1,298 files scanned, passed**.
- Prebuild dry-run: **629 checks discovered**, including RUN674 as check 629.
- New stylesheet braces balanced: **70 opening / 70 closing**.

A complete Next.js production build, TypeScript typecheck, lint, Playwright visual run, and real-device Pi Browser acceptance were not completed in this environment. The prior environment limitation remains: the project requires Node `^24.15.0` and the extracted source does not contain a complete installed dependency tree. This is not a production certification.

### What was intentionally not changed

- No new mission reward amounts or GHC issuance rules were created. Existing mission reward amounts are zero and the current challenge flow is explicitly informational/verification-oriented. Adding new financial incentives without a reviewed server-side rule, anti-abuse policy, ledger integration and operator approval would be unsafe.
- No achievement unlock criteria or unlock records were fabricated. The UI only renders canonical definitions and server-confirmed unlock timestamps.
- No reward claim, XP, streak, wallet, Pi, payout, settlement, or transaction authority was modified.
- No Mainnet Supabase schema/data, Vercel environment, live deployment, or GitHub repository was changed.
