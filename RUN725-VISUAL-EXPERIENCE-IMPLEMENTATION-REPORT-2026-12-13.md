# RUN725 — Visual Experience Implementation

Date: 2026-12-13  
Source baseline: user-supplied `GREENHAVEN-0.338.283-RUN723-MASSIVE-12-SERVICE-VISUAL-REFINEMENT-2026-12-13.zip`  
Candidate: `0.338.283-RUN725`  
Status: **Implementation candidate created; runtime/browser acceptance and release gates remain open.**

## Implemented

1. Added `app/gh-immersive-experience-run725.css`, imported after RUN723.
2. Added a deliberate two-theme surface treatment: pearl/emerald light surfaces and deep-forest/luminous-emerald dark surfaces.
3. Added scoped refinements for the RUN723 service modules (feed, communities, messaging, marketplace, wallet, jobs, education, events, transport, hospitality and charity). Existing per-service accent identity remains in place.
4. Added dashboard metric/card styling hooks and attached the wallet balance hero and individual wallet summary metrics to those hooks. Pi and GHC rails remain separate; wallet calculations, data loading and action handlers were not changed.
5. Refined GH Pulse's existing short-video screen with presentation hooks for the immersive video stage, creator/caption area and existing playback controls. Existing video endpoint, media source, view tracking, progress tracking, autoplay/mute state, and previous/next handlers are unchanged. No new like, comment, share, trading or monetization behavior was invented.
6. Added safe-area handling, narrow phone rules (including under-360px), tablet/desktop sizing, visible focus and reduced-motion support.
7. Added `scripts/check-run725-immersive-experience.mjs` and `npm run check:run725-ui`.

## Files changed

- `app/gh-immersive-experience-run725.css` (new)
- `app/layout.tsx`
- `components/ghc/short-video-screen.tsx`
- `features/wallet/wallet-balance.tsx`
- `scripts/check-run725-immersive-experience.mjs` (new)
- `package.json`

No API route, database migration, SQL, Supabase configuration, auth/session logic, Pi SDK permission, payment/payout, transaction PIN, GHC ledger, inventory/order mutation, or messaging delivery source was changed.

## Verification performed

| Check | Result |
|---|---:|
| RUN725 visual implementation contract | 31/31 PASS |
| Existing RUN723 12-service contract | 36/36 PASS |
| RUN663 experience-quality contract | 19/19 PASS |
| RUN720 signature-stripe contract | 8/8 PASS |
| RUN721 first-wave contract | 9/9 PASS |
| JSX safety scan | PASS, 1,305 files scanned |

## Open gates / limitations

- Local runtime is Node `22.16.0`; the repository pins Node `24.15.0` in `.nvmrc`. Node 24 is not installed in this runtime.
- `node_modules` is absent. Prebuild, TypeScript, ESLint, Next production build, Playwright, and rendered browser screenshots were not run.
- The connected Vercel project's currently recorded deployment is not this local RUN725 candidate. No deployment was triggered, so no claim of live-browser visual acceptance is made.
- The existing RUN700 reconciliation check reports 20/22: the candidate package/lockfile and in-app release version mismatch, and release parity/Mainnet contracts do not identify the same product version. These are existing release identity blockers and were not silently rewritten as part of a presentation-only change.
- Testnet/Mainnet database activity was not performed. No migration was applied. Mainnet remains untouched.

## Release decision

RUN725 is a local implementation candidate, not a production-ready release. Before acceptance, install/use Node 24.15.0, run the full prebuild/typecheck/lint/static/build suite, execute authenticated Playwright checks at 320/360/375/390/412px in both themes, and inspect actual rendered screens for all twelve services. Resolve the existing release identity blockers through a separate, explicit release reconciliation. Only then consider a Testnet preview deployment and operator verification. No GitHub push, PR, Vercel deployment, database mutation, or Mainnet action was performed.
