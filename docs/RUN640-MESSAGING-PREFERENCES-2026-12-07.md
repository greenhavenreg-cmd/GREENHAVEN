# RUN640 — Messaging preferences and interaction consistency

Date: 7 December 2026  
Package/source version: `0.338.252`  
Parent candidate: RUN639 (`0.338.251`)

## Implemented

1. Added an authenticated, no-store client read helper for the existing per-conversation preferences endpoint.
2. Extended the typed preference patch contract to cover `readReceiptsEnabled` and `quickReaction` alongside existing pin/archive/mute fields.
3. Hydrated viewer-specific preference values from the server when the conversation information panel opens. The UI does not represent an unconfirmed value as saved.
4. Added an accessible read-receipts switch backed by the existing server RPC.
5. Added a bounded quick-reaction selector using the existing server preference RPC.
6. Added pending-state protection to prevent concurrent preference writes from racing.
7. Added optimistic updates with rollback and explicit error copy whenever the server does not confirm a durable save.
8. Passed the saved quick reaction into the active message action sheet so the preference changes the actual interaction order rather than remaining an unused database field.
9. Added RUN640 static contract assertions and registered them at the front of `verify:static`.
10. Updated release metadata, package lock root version, source-of-truth docs and documentation hygiene requirements.

## Existing durable controls inherited

RUN639 already connected message reactions, edit, forwarding, reporting, pin/unpin and owned durable voice-note delivery. RUN640 inherits those changes and the prior messaging inbox, receipts, typing/presence, search, pagination, attachment validation, conversation preferences and direct-call foundation.

## Important boundaries and gaps still open

- No schema migration was required; this work uses the existing `gh_get_conversation_controls` and `gh_set_conversation_controls` RPCs from the messaging controls migration.
- No claim is made that read-receipt preference is a global account setting; it is per conversation.
- The quick reaction is prioritized in the existing long-press action sheet. It does not silently react on a tap or double-tap.
- Scheduled messages and disappearing messages remain unavailable because a durable scheduler/expiry worker and lifecycle are not installed.
- Group voice/video calls remain unavailable; direct calls remain one-to-one.
- Voice-note media remains not end-to-end encrypted.
- This archive has not been deployed, and no Supabase migration, GitHub push, Vercel deployment or financial operation was performed.

## Verification

The RUN640 contract is a source-level assertion suite. It must be run alongside RUN639 messaging interaction checks and the focused messaging regression contracts. A Node 24.15.x production build, full typecheck/lint, browser/device tests and multi-account server integration tests remain release gates; do not interpret source-contract success as production certification.
