# Release candidate 0.338.188 — RUN535

**Date:** 30 November 2026  
**Status:** Source candidate only; production remains NOT APPROVED.  
**Baseline:** RUN534 (`0.338.187`), ultimately derived from user-designated RUN529 (`0.338.182`).

## Scope

RUN535 fixes a cross-screen mobile scroll instability in the shared app shell. The prior bottom-navigation auto-hide implementation collapsed the nav's height/flex basis during scrolling, while pointer-down on the main content restored it. Scroll events could hide it again, creating a layout-resize feedback loop during touch momentum. Competing nested scroll listeners and message-typing events also controlled the same state.

The navigation now keeps an invariant flex footprint and is not hidden or restored by scroll/touch events. The main mobile shell uses `100svh` to avoid dynamic viewport changes from Android browser chrome. The shared collapsing-header hook uses hysteresis, coalesces scroll work, avoids per-frame scroll-position state updates and cancels pending animation frames on unmount. Mobile shell chrome avoids expensive live backdrop blur sampling.

## Safety

No financial, wallet, GHC, payment, payout, withdrawal, authentication, curation, database, migration, provider, or server authorization logic changed. No migration or remote configuration was applied. No Git push or Vercel deployment occurred.

## Verification

RUN535 scroll-stability static contract: 11/11. Full `npm run verify:static`: PASS, including release-integrity and documentation-hygiene gates. Node 22.16.0 is below the declared Node 24.15.0 requirement; dependencies are not installed. Full TypeScript, lint, Next.js build and device-level Android/Pi Browser acceptance remain outstanding.
