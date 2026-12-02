# RUN535 upgrade worklog — 0.338.188

**Date:** 30 November 2026  
**Baseline:** RUN534 / 0.338.187 candidate  
**Scope:** Cross-screen mobile scroll stability, app shell and navigation geometry.

## Root cause

The application shell hid the bottom navigation by setting `min-height`, `height`, `flex-basis`, padding and `max-height` to zero when scroll handlers emitted a hide event. The main content occupied the newly freed flex space. A `pointerdown` on the main region then immediately restored the nav, and the scroll handler could hide it again on the next frame. This altered the scroll viewport while touch momentum was still active, producing visible vibration/jamming. The app also used `100dvh` for the mobile shell, which can change as browser chrome collapses/expands. The shared header hook also evaluated direction on every animation frame and used a single threshold without hysteresis.

## Changes

- Removed the scroll-driven nav hide/show controller and its competing nested scroll event handlers.
- Removed pointer-down nav reveal and the dead message-typing/nav visibility event producers.
- Kept the bottom nav at a fixed flex basis/minimum height for the lifetime of the shell; it no longer collapses during scrolling.
- Switched primary `.gh-app-shell` to `100svh` with `100vh` fallback for stable mobile viewport geometry.
- Added a 20px hysteresis band to compact-header threshold handling.
- Removed per-frame scroll-position React state updates and added animation-frame cancellation on unmount.
- Removed mobile live backdrop blur sampling from shell chrome to reduce GPU compositing pressure.
- Added a 10-assertion static regression contract and registered it first in `verify:static`.

## Scope safety

No wallet, GHC ledger, payment, payout, withdrawal, auth, curation, business-domain, Supabase, SQL migration or provider logic was changed. No remote database changes, environment changes, Git push or deployment were performed.

## Verification

- RUN535 scroll-stability contract: 11/11 passed.
- Full `npm run verify:static`: PASS (complete repository suite).
- Node.js available: 22.16.0; required: 24.15.0.
- Dependencies absent in the workspace; TypeScript, ESLint and Next.js production build remain unverified.
- Device-level Android/Pi Browser acceptance remains outstanding.

## Coordinated release implementation steps

1. Inspected the RUN534 source candidate and mapped all shared app-shell scroll and navigation controllers.
2. Identified the bottom-navigation flex-collapse behavior and the main-content pointer-down reveal as a feedback loop.
3. Removed the app-shell scroll capture handler that resolved nested scrollers and emitted competing nav visibility events.
4. Removed the shared bottom-navigation visibility listener and message-typing event producers.
5. Kept the bottom navigation at a constant flex basis and minimum height, independent of scroll position.
6. Removed main-content pointer-down behaviour that changed navigation visibility during touch gestures.
7. Replaced dynamic viewport sizing on the primary app shell with stable small viewport sizing and a legacy fallback.
8. Hardened the shared header hook with threshold hysteresis, animation-frame coalescing, and unmount cleanup.
9. Reduced mobile compositor work by disabling live backdrop blur on shell chrome.
10. Added and registered the RUN535 scroll-stability regression contract, synchronized release metadata, and regenerated the migration inventory without changing any migration source.

## Source-only verification scope

This is source-only verification scope: the focused static contract and repository static regression scripts can validate source invariants, but cannot prove physical-device scroll smoothness or the full browser rendering lifecycle. Device acceptance must be performed on Android Chrome and Pi Browser before release.

Required Node runtime: Node.js 24.15.0. Available in this workspace: Node.js 22.16.0. The complete dependency-backed build remains outstanding.
