# RUN591 — Phase 6 messaging and communication start

Date: 2026-12-03  
Baseline: RUN590 (`0.338.224`)  
Status: Phase 6 started; existing messaging and notification foundations retained as source, with cross-surface communication reliability as the next engineering focus.

## Current foundation confirmed in source

- Inbox and conversation reads use authenticated identity, participant membership checks, bounded fail-closed rate limits, private/no-store responses and explicit outage states.
- Direct messages, private groups and Community Chat have separate classification and membership behavior. Opening a conversation does not silently enroll a user in Community Chat.
- Thread history supports bounded cursor pagination, durable message-ID deduplication, chronological merging, stale-request cancellation and scroll-position preservation.
- Composer drafts are bounded and namespaced by canonical account identity and conversation. Message send receipts support safe retry/replay behavior.
- Message deletion distinguishes changed, missing and not-owned rows. Read/write store methods preserve the requested HTTP method and payload.
- Notification surfaces include source-health truth, exact unread counts, history pagination, authenticated read/mutation boundaries, preferences, deep links and delivery readiness reporting.
- Web Push worker code is disabled by default and requires operational heartbeat/readiness evidence; no sender, scheduler, secret or remote push activation is implied.

## Phase 6 engineering sequence

1. **Inbox and conversation lifecycle:** reconcile create/archive/leave/block/delete behavior, participant changes, account switching and stale conversation hydration.
2. **Delivery, receipts and retries:** prove idempotent sends, receipt recovery, offline queue behavior, retry classification, read cursors and duplicate suppression under concurrent devices.
3. **Attachments and media ownership:** validate upload authorization, object ownership, MIME/size limits, malware/scanning hooks, signed URL expiry and deletion/retention behavior.
4. **Calls and presence:** verify call invitation/accept/reject/timeout state, permission lifecycle, identity changes, privacy controls and stale presence expiry.
5. **Notifications and deep links:** verify source-to-notification mapping, dedupe, read/dismiss semantics, preference enforcement, deep-link authorization and push delivery/outbox recovery.
6. **Community and commerce conversations:** bind each thread to its authorized community/order context; enforce participant changes, seller/buyer privacy and context expiry without leaking order or member data.
7. **Accessibility and performance:** keyboard/screen-reader semantics, reduced motion, low-bandwidth media handling, large inbox pagination and mobile-device reliability.

## Acceptance criteria

- No conversation, message, attachment, call or notification data crosses canonical account or participant boundaries.
- Failed reads/writes are visible as unavailable/retry states, never false empty inboxes or false send success.
- Retries and provider callbacks are idempotent; durable receipts and outbox state explain every send/delivery outcome.
- Attachment metadata and media access are server-authorized and time-bounded.
- Call controls and presence remain truthful through permission denial, tab/background transitions and account changes.
- Notification deep links re-check current authorization at destination; a notification is not an access token.
- Two-account, two-device and outage/concurrency tests pass before production acceptance.

## Initial RUN591 focus

RUN591 consolidates the Phase 5 exit boundaries and starts Phase 6 with an integrated source gate over message read/membership, inbox outage truth, durable receipt behavior and notification authentication. It does not activate external push delivery or mutate any remote service.
