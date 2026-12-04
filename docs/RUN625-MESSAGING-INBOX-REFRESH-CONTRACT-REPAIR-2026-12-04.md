# RUN625 — Messaging inbox refresh contract repair

Base: user-designated `GREENHAVEN-0_338_236-RUN624-PREBUILD-CHECK-FIX-2026-12-04.zip`.
Package version remains `0.338.236`.

## Findings

The production bundle compiled, but TypeScript rejected `messaging.refreshConversations` because the actual `GHCMessagingContext` type and provider value did not expose that method. The Messages screen also attempted to call an undeclared `loadConversations` method. This was a provider/screen contract mismatch, not a missing optional declaration.

The build log also reported unnecessary `useMemo` dependencies in `components/ghc/global-search.tsx` and a missing effect dependency caused by reading the `messaging` object rather than a stable callback.

## Changes

- Added a typed `refreshConversations` method to the messaging context contract and provider.
- Implemented it with the authenticated, no-store `apiListConversations(100)` helper.
- Validate HTTP success, application success and the conversations array before updating canonical provider state. Malformed rows are excluded.
- Retain the last known inbox on failed or malformed refresh responses; a transient API failure is never interpreted as an empty inbox.
- Routed reconnect reconciliation, section refresh, group creation and pull-to-refresh through the same provider method.
- Removed the unsupported `loadConversations` call sites.
- Corrected the reconciliation effect dependency and trimmed unused global-search memo dependencies.
- Updated RUN496's checker to accept the current stable retry ID argument on the voice-note media send; no idempotency behavior was removed.
- Added RUN625's 11-assertion source-contract gate to `prebuild:checks` and `verify:static`.
- Reclassified current 4 December documentation records and synchronized the source-of-truth and index records.

## Verification

- RUN545 Messaging production contracts: 37/37.
- RUN621 Message scroll/reader position: 9/9.
- RUN623 Media send/retry contract: 11/11.
- RUN624 Post-detail action parity: 11/11.
- RUN496 Voice-note delivery: 4/4 after checker correction.
- RUN625 Messaging inbox refresh contract: 11/11.
- Full `verify:static`: first pass exposed the stale RUN496 checker and four unclassified current-date documentation records; those have been repaired and the chain is being rerun.

## Release boundary

The execution environment provides Node 22.16.0, while the repository requires Node `^24.15.0`. Dependency installation did not complete in the available execution window. Therefore no supported-runtime TypeScript, ESLint or Next.js build result is claimed. Run the full prebuild, typecheck, lint and production build with Node 24.15.x before deployment.

No GitHub push, Vercel deployment, Supabase migration, production database mutation, external provider call or live financial mutation was performed. Pi-funded GHC acquisition and paid business checkout remain gated.
