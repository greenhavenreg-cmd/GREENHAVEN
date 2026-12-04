# RUN621 — Message scroll and reader-position hardening

Date: 2026-12-04  
Base: RUN620 — Community, Messages, Profile and Feed UX  
Scope: `components/ghc/message-screen.tsx` plus source regression gate.

## Finding

The selected conversation message log previously scrolled its bottom sentinel into view whenever the message count changed. This meant an incoming message could pull a user away from older content while they were reading. That behaviour is especially disruptive on mobile and can make the conversation feel unstable during active group or Community discussions.

The inbox pull-to-refresh gesture also stored its start coordinate as an ad-hoc property on a DOM element. It did not explicitly clear that pending gesture on `touchcancel`.

## Changes

- Track whether the reader is within 120 CSS pixels of the bottom using a component ref.
- Auto-follow new messages only while the reader is already near the latest message.
- Preserve the existing scroll-height compensation when older messages are prepended.
- Reset follow mode when a conversation is explicitly opened.
- Keep explicit send behaviour: after a successful send, return to the newest message.
- Replace the DOM `_pullY` expando with a typed component ref.
- Clear pull-to-refresh gesture state on `touchcancel` and consume it on `touchend`.
- Add `check-run621-message-scroll-reader-position.mjs` to `prebuild:checks` and `verify:static`.

## Verification

- RUN621 scroll contract: 9/9.
- RUN620 Community/Profile UX: 13/13.
- RUN545 messaging production contract: 37/37.
- RUN616 Community Chat membership automation: 12/12.
- Full prebuild, full TypeScript project check, lint and Next.js production build were not run in this environment. Runtime is Node 22.16.0 while this repository requires Node 24.15.0; dependencies are not installed in the extracted archive.

## Boundaries

No schema or migration edits. No financial, wallet, Pi, GHC issuance, membership authority or messaging authorization logic changed. No deployment or live runtime verification performed.
