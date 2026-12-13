# GreenHaven upgrade worklog — 0.338.251 / RUN639

**Date:** 7 December 2026  
**Parent:** RUN638 (`0.338.250`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Status:** source-only review candidate; production NOT APPROVED.

## Coordinated implementation steps

1. Audited the active Messages inbox/thread path and identified action-sheet callbacks that were supported by the component but not connected by the active screen.
2. Wired message reactions to the existing `domains.messaging.react` operation and durable session-authoritative reaction RPC rather than local-only reaction mutation.
3. Added inline message editing with bounded text, non-empty validation, durable domain save, and a confirmed-success result so rejected writes do not close the editor.
4. Added a conversation destination picker for forwarding and routed forwarded text through the authenticated message send operation. The picker excludes the current and archived conversations.
5. Kept forwarding privacy-safe: the UI clearly labels forwarded text and does not re-share attachments owned by another account.
6. Connected received-message reporting to the existing moderation/report domain and connected message pin/unpin controls to the existing durable PATCH operation.
7. Repaired the context forward helper so it requires a distinct active destination and no longer fabricates a local-only forwarded message.
8. Updated voice-note media handling so audio uploads use the authenticated owned-media path and are sent as durable message attachments. Audio MIME metadata restores the voice playback presentation after history reload.
9. Preserved existing conversation membership checks, session-derived actor identity, privacy/block policy, durable rate limits, bounded JSON, media ownership validation, message idempotency, offline draft retention, read receipts, presence and reader scroll-position behavior.
10. Added RUN639 messaging regression coverage and refreshed release metadata, current build context, project truth, README, source-of-truth and migration inventory version references.

## Verification evidence

- RUN639 messaging interaction contract: 27/27.
- Existing messaging/community/media checks passed in focused runs: RUN495 5/5, RUN496 4/4, RUN508 24/24, RUN505 7/7, RUN506 5/5, RUN545 37/37, RUN550 18/18, RUN553 55/55, RUN616 12/12, RUN617 12/12, RUN621 9/9 and RUN623 11/11.
- RUN638 productivity/team platform contract: 56/56 after release metadata synchronization.
- Release hygiene: 17/17; production safety scan: 21/21; dependency lock consistency passed; migration inventory synchronized (265 migration files).
- TypeScript transpile syntax checks passed for the changed TSX/TS files.
- The complete `verify:static` command exceeded the workspace 200-second execution window when run as one process. Its command chain was then executed in two sequential segments (through RUN594, then RUN596 through RUN624); all checks in both segments passed. The separate documentation hygiene gate also passed. The full `prebuild` runner was not executed; its dry-run discovered 593 checks.

## Source-only verification scope and open gates

This archive was edited in a Node 22.16.0 environment without installed project dependencies. The project requires Node.js 24.15.0. Full dependency-backed typecheck, ESLint, prebuild execution and Next.js production build remain required under the supported runtime. A direct global `tsc` attempt without installed dependencies was inconclusive because React/Next/Node type packages are absent; changed files passed TypeScript transpile syntax checks. Browser/device two-account acceptance remains required for concurrent reactions, edit conflicts, forwarding privacy, reporting, audio playback/retry, and account switching.

Scheduled and disappearing messages remain unavailable for durable messaging because no reviewed scheduler/expiry worker is installed. Group calling remains out of scope. Voice notes are owned durable media, not end-to-end encrypted. No database migration was added or applied; no GitHub push, Vercel deployment, Supabase mutation, Pi payment, wallet consent change or payout action occurred.
