# RUN622 — Social Reliability, Attachment Recovery and Accessibility

Date: 2026-12-04
Base: RUN621 message-scroll reliability archive
Version: 0.338.236
Status: source review candidate; not production-approved

## Scope

This pass addresses cross-cutting reliability in Feed, Profile, Messages and Community while preserving existing server-authoritative APIs and security boundaries.

## Changes

### Messages reconnect reconciliation
- The `ghc:messaging-reconcile` listener now refreshes the durable conversation inbox.
- If a conversation is open, it reloads that conversation's message window.
- It preserves the current reader-follow preference and does not clear the conversation-scoped draft.
- Failed refreshes preserve the last known messages rather than presenting an empty conversation.

### Attachment recovery and failure isolation
- Attachment selection fails closed if the durable message sender is unavailable.
- Each selected file is processed independently; one failed upload/send no longer prevents later files from being attempted.
- Failed file names are surfaced to the user.
- The UI distinguishes a successful durable upload from confirmed message delivery. No claim of delivery is made by the upload step.

### Accessibility baseline
- Feed, Profile, Messages and Community receive a consistent visible keyboard-focus indicator.
- Focused controls receive scroll margin to reduce obstruction by sticky chrome.
- Reduced-motion preferences are respected for transitions and animations in these social surfaces.
- Existing component-level labels, tab semantics and touch-target contracts remain in place.

### Performance policy
- Existing feed IntersectionObserver + manual fallback, Profile cursor pagination, Community board cursor pagination, and Messages bounded history window are retained.
- No list virtualization library was added. Existing paginated windows are already bounded; virtualization should be introduced only after real-device measurements demonstrate DOM/rendering pressure and after variable-height media, focus restoration, scroll anchoring, and screen-reader semantics are validated.

## Research basis

- WCAG 2.2: text contrast, focus visibility, focus not obscured and minimum target size: https://www.w3.org/TR/WCAG22/
- W3C WAI guidance on focus appearance: https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance
- web.dev guidance on virtualizing long lists: https://web.dev/articles/virtualize-long-lists-react-window

Research is used as design guidance, not as evidence of WCAG certification. Automated source contracts do not replace manual assistive-technology and real-device testing.

## Focused verification

RUN622 contract: 12/12.
RUN621 scroll/reader position: 9/9.
RUN620 Community/Profile UX: 13/13.
RUN545 Messaging production: 37/37.
RUN543 Community production: 26/26.
RUN544 Community depth: 37/37.
RUN557 Profile/Community hardening: 61/61.
Phase 5 Feed quality: 25/25.
RUN272 Feed/Profile integrity: 48/48.
RUN554 Profile production readiness: 80/80.
RUN555 Profile card/editor hardening: 20/20.
RUN572 post engagement rosters: 14/14.
RUN573 roster pagination: 13/13.

Total focused assertions: 395 passed.

## Not verified / release boundary

- Full 581+ prebuild pipeline has not been executed.
- Full dependency-backed TypeScript, ESLint and Next.js production build have not been run.
- Runtime is Node 22.16.0 in this environment; package requires Node ^24.15.0.
- No Pi Browser / Android real-device performance recording or accessibility audit has been performed in this pass.
- No Testnet migration was applied, no database was changed, no GitHub push or Vercel deployment occurred.
- Production remains NOT APPROVED pending operator Testnet receipt, migration application/postflight verification and supported Node 24 runtime build.

## Known product gaps retained honestly

- A durable media upload is not equivalent to a sent/delivered message. Failed sends are surfaced, but this pass does not introduce a durable client-side attachment retry queue.
- Multi-device consistency still depends on server/realtime reconciliation and needs multi-session acceptance testing.
- End-to-end encryption is not claimed.
- Group audio/video calling is not claimed.
- No client-side list virtualization was introduced without performance evidence.
