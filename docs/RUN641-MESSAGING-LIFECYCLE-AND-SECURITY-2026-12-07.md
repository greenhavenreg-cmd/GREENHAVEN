# RUN641 — Messaging lifecycle, delivery and security hardening

**Candidate:** `0.338.253` · **Date:** 2026-12-07 · **Derived from:** RUN640 `0.338.252`

## Delivered in this candidate

1. Durable scheduled-message queue with actor/conversation/request idempotency, 1-minute to 30-day bounds, cancellation, leased worker claims, retry/backoff and terminal failure after eight attempts.
2. Authenticated schedule/list/cancel API; no client-supplied sender identity is trusted.
3. Worker uses the canonical `appendMessage` path at send time. Membership, current direct-message privacy/block policy, current conversation state, server-side idempotency, receipts and normal message persistence are therefore rechecked at delivery.
4. Notification fan-out is retried idempotently after delivery. The existing notification RPC deduplicates by message and recipient.
5. Conversation-level expiry policy (1 hour to 30 days) with owner/admin control for group/community conversations and per-member control for direct conversations.
6. New messages inherit the active expiry policy. A feature gate makes the sender fail closed if the policy table is unavailable after activation.
7. Batch expiry worker redacts message body and attachment references, marks the message deleted and retains a minimal expiry marker.
8. Composer schedule panel and conversation-details expiry controls are wired to authenticated APIs and require durable server confirmation.
9. Worker uses a constant-time comparison for its dedicated secret and is safe to invoke repeatedly; leases and idempotency protect concurrent/replayed execution.

## Operational activation (deliberately not automatic)

The migration `20261207110000_run641_messaging_scheduler_expiry.sql` is **REVIEW_REQUIRED and unapplied**. Do not enable either feature flag until the migration has been rehearsed on disposable PostgreSQL, migration history reconciled, and the target schema/ACLs verified.

Required environment settings after migration approval:

- `GH_MESSAGING_WORKER_SECRET`: random secret of at least 32 characters; worker accepts only `Authorization: Bearer <secret>`.
- `GH_MESSAGING_SCHEDULED_ENABLED=true`: enables schedule API and queue worker.
- `GH_MESSAGING_EXPIRY_ENABLED=true`: enables expiry settings, message expiry stamping and expiry worker.

Invoke `POST /api/internal/messaging/worker` at least once per minute from a trusted scheduler that can attach the worker secret. Do not expose the secret in browser code. Confirm the hosting plan supports the chosen scheduler cadence. The endpoint returns counts only and never returns message bodies.

## Important expiry limitation

RUN641 removes message text and attachment references from the canonical message row. It does **not** delete media bytes from object storage. Storage deletion, CDN cache expiry, backup retention and legal-hold handling require a separate storage lifecycle integration and verified object ownership mapping. Until that is implemented, the UI and policy copy explicitly describe database redaction rather than promising complete erasure of every uploaded byte.

## Group voice/video calls — safe status

The existing durable call schema and call-start policy are one-to-one: the current server accepts exactly two active conversation members and the session model has one caller and one callee. Group calling cannot safely be enabled by merely relaxing that check. A production implementation requires a room/participant state machine, per-participant authorization and revocation, SFU media transport, short-lived room credentials, reconnect/ICE handling, host/moderator controls, participant limits, abuse controls, call event history and load/region testing. TURN credentials alone do not provide a scalable multiparty media server. RUN641 therefore preserves one-to-one call enforcement and does not misrepresent group calls as available.

## End-to-end encryption — safe status and target design

Current messages and voice media are not end-to-end encrypted: message bodies and attachment references are persisted in server-readable form. RUN641 does not add a cosmetic “encrypted” badge or claim encryption where the server still receives plaintext.

The approved design target is a versioned client-side envelope protocol:

- Per-device identity signing key and per-device ECDH key; private keys generated and retained on-device, never uploaded in plaintext.
- Signed, expiring pre-key bundles with one-time pre-keys and server-side atomic consumption; replay protection and key versioning.
- Per-conversation sender-key epochs for groups, authenticated membership-change rotation, and removal/revocation of departed devices.
- AEAD encryption (AES-256-GCM) with HKDF-derived keys, unique 96-bit nonces, authenticated envelope metadata (conversation, sender device, message ID, protocol version and key epoch), and strict nonce uniqueness.
- Device verification/key-change warnings, transparency/audit history, multi-device linking by QR/verified transfer, and explicit recovery trade-offs. Account password reset must not silently decrypt old history.
- Attachment encryption before upload; separate random content key per object; ciphertext-only object storage; encrypted filename/MIME/thumbnail metadata; key delivery to authorized devices only.
- Forward secrecy and post-compromise recovery require a reviewed ratcheting protocol implementation (prefer a maintained, independently audited Signal-protocol implementation rather than a bespoke ratchet).

Before activation, the migration/API/client work must be designed as a single protocol. Mixed plaintext/encrypted conversations need explicit downgrade protection and user-visible state. A server-side migration must never silently claim historical plaintext messages became encrypted.

## SQL acceptance harness

After applying the migration on a disposable database, run `supabase/tests/run641_messaging_lifecycle_acceptance.sql` for schema/RLS/RPC ACL checks and `supabase/tests/run641_messaging_lifecycle_transactional.sql` for actor isolation, schedule idempotency, lease fencing, cancellation and expiry redaction. Both are rollback-scoped. A two-session concurrent worker race and real browser/device acceptance still require the additional matrix below.

## Multi-account / concurrency acceptance matrix

Run against disposable PostgreSQL and two or more real test accounts before Testnet activation:

1. Same actor + same request ID + identical payload returns the same schedule; changed body/time returns `IDEMPOTENCY_CONFLICT`.
2. Different actors cannot list or cancel each other's scheduled rows, even when they share a group.
3. Removed members, blocked peers, and newly restricted direct-message recipients cannot deliver a previously scheduled message; worker records retry/failure without bypassing canonical append checks.
4. Two workers racing on the same due batch receive disjoint leased rows (`SKIP LOCKED`). Expired leases are reclaimed; stale lease tokens cannot finish a newer claim.
5. Crash after message insert but before schedule acknowledgement retries with the same client message ID and creates exactly one message; notification fan-out is deduplicated per recipient.
6. Cancel-vs-claim race has one terminal winner; a claimed row cannot be cancelled by an ordinary member endpoint.
7. Expiry policy updates race safely with send operations; each new message receives either the old or new policy timestamp, never an invalid timestamp.
8. Two expiry workers racing on the same due set redact each message once; active rows are not redacted early; already-deleted rows remain stable.
9. Verify read receipts and unread counts after cross-device send/read, reconnect, duplicate event delivery, and concurrent sends. Confirm notification list, badge and deep link all reference the same conversation/message.
10. Test account switch during pending fetch/send, stale request cancellation, offline queue replay and same-device multi-tab concurrency.

## Browser and mobile acceptance

Test Chrome desktop, Android Chrome, Pi Browser Android, Safari iOS where supported, and the deployed PWA. Verify date/time local-zone handling and DST boundaries; schedule controls with keyboard/screen reader; offline draft preservation; background/foreground resume; low-memory tab restoration; media permission and call interruption behaviour; push notification deep links; group membership changes; and no duplicate delivery after reconnect.

## Explicit non-claims

- Migration not applied to Supabase.
- Worker scheduler not configured in Vercel or elsewhere.
- No group voice/video room implementation or SFU deployment.
- No end-to-end encryption or key-management activation.
- No live multi-account, browser, Pi Browser or device E2E run in this environment.
- No full Next.js production build/typecheck (runtime requirement is Node 24.15.x; current environment lacks project dependencies).
- No GitHub push or Vercel deployment.
