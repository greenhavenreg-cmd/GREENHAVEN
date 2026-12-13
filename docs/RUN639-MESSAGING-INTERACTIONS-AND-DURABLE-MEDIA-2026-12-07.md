# RUN639 — Messaging interactions and durable media integration

**Release:** `0.338.251`  
**Base:** RUN638 — `0.338.250`  
**Scope:** Active Messages inbox/thread UI, message action sheet, messaging domain/context wiring, durable voice attachment delivery.

## Audit findings addressed

The active Messages screen did not pass several already-supported callbacks to `MessageBubble`, leaving reactions, forwarding, reporting, editing and message pinning inaccessible from the message action sheet. The durable backend and context/domain methods existed, but the UI wiring was incomplete. The context reaction methods also used local-only state mutation instead of the existing durable `messaging.react` domain operation. The voice-note path sent audio as a generic file, so history reload could not reliably render it as an audio player. The standalone context voice-note method was device-local only.

## Implementation

1. Wired message reactions to the durable domain operation and the session-authoritative reaction RPC. Durable reaction counts and viewer-selected state are now displayed inline and can be toggled from the bubble or action sheet.
2. Added an inline message-edit composer. It enforces non-empty, 8,000-character bounds and only closes after the context confirms a successful edit; server rejection keeps the edit panel open.
3. Added a forward destination picker. It excludes the current and archived conversations, sends through the authenticated message API, labels forwarded content, and does not re-share attachments owned by another account.
4. Wired message reporting to the existing moderation/report domain for received messages.
5. Wired pin/unpin actions to the existing durable message PATCH API and rollback behavior.
6. Corrected the context forward helper so it requires a separate active destination and uses the durable send-message operation rather than inserting a local-only message.
7. Changed the context reaction helpers to use `domains.messaging.react`, which calls the durable API when durable messaging is enabled.
8. Changed message editing to return a confirmed boolean so the UI does not close on a rejected write.
9. Promoted voice notes to a durable media flow: audio uploads use the authenticated media owner boundary, the message row stores a server-authorized file attachment, and the client represents the attachment as a voice message. History mapping recognises audio MIME metadata and restores the audio player. Failed sends remain retryable using the original idempotency key.
10. Preserved existing session-derived actors, membership checks, privacy/block checks, bounded request payloads, durable rate limits, attachment ownership validation, and no-store response behavior.
11. Added RUN639 focused regression checks and registered them in `verify:static` and `prebuild:checks`.

## Verification

- RUN639 messaging interaction contract: 27/27.
- RUN495 message retry/draft contract: 5/5.
- RUN496 voice-note delivery contract: 4/4.
- RUN508 secure idempotency/reaction contract: 24/24.
- RUN505 inbox outage integrity: 7/7.
- RUN506 direct-call control state: 5/5.
- RUN545 messaging production contract: 37/37.
- RUN550 composer/community hardening: 18/18.
- RUN553 composer/community second pass: 55/55.
- RUN616 Community Chat membership automation: 12/12.
- RUN617 Community visual system: 12/12.
- RUN621 message scroll/reader position: 9/9.
- RUN623 media send/retry contract: 11/11.
- RUN638 productivity/team platform contract (release metadata updated): 56/56.
- Changed TSX/TS files passed TypeScript transpile syntax checks. Full project typecheck and lint were not run because dependencies are not installed in this workspace.

## Explicit limitations / release gates

- Full Node 24.15.0 `verify:static`, typecheck, ESLint and production build remain required. This environment uses Node 22.16.0 and has no `node_modules`.
- No browser/device E2E was run. Test with two authenticated accounts on Android/Pi Browser and desktop, including simultaneous reactions, edit conflicts, forward destinations, report submission, voice playback, retry and account switching.
- Voice media is stored as a normal owned media asset with audio MIME metadata; it is not end-to-end encrypted.
- Scheduled messages and disappearing messages remain unavailable for durable messaging because no reviewed scheduler/expiry execution lifecycle is installed. They must not be represented as active capabilities.
- Group voice/video calls remain outside this release; current direct calls are one-to-one.
- No new database migration was required or added. No Supabase migration was applied, no GitHub push or Vercel deployment was performed, and no Pi, wallet, payout or financial behavior was changed.
