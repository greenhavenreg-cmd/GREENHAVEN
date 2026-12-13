# RUN592 — Phase 6 messaging and communication implementation closeout

Date: 2026-12-03  
Source: RUN591 (`0.338.224`)  
Candidate: RUN592 (`0.338.224`)  
Status: Phase 6 is closed for programme sequencing at the source-contract level. External delivery, media scanning, live-call infrastructure and multi-device operational acceptance remain open.

## Completed source-level scope

- **Conversation and inbox:** authenticated inbox/conversation reads, active-member checks, bounded pagination, no-store responses, explicit unavailable states, and distinct direct/group/community conversation classification.
- **Message delivery:** durable message persistence, `(conversation, sender, client_message_id)` idempotency, replay-safe receipts, server-side membership checks, bounded request bodies, edits/deletes/reactions/pins and notification fan-out only after newly accepted durable sends.
- **Client recovery:** account/conversation-scoped drafts, offline queue/flush boundaries, chronological history merge, duplicate suppression, stale request cancellation and scroll-position preservation.
- **Attachments:** server-side owned-attachment validation, message attachment policy and bounded attachment metadata. Object-store scanning, signed-URL expiry/rotation and retention/deletion proof are still external acceptance items.
- **Presence and calls:** authenticated/rate-limited presence; durable call sessions, participant-scoped state transitions and signaling RPCs; calls remain unavailable unless explicit TURN configuration and enablement are present.
- **Signaling payload hardening:** RUN592 validates matching SDP offer/answer types, bounded SDP length, ICE candidate shape/field allowlists and numeric bounds before durable RPC persistence. Unknown fields and oversized/malformed payloads fail at the API boundary.
- **Notifications:** authenticated notification reads/mutations, source health, unread counts/history, preference and deep-link contracts. Remote push remains disabled until sender heartbeat and approved operational activation are in place.
- **Contextual threads:** Marketplace order conversation creation requires buyer/seller participation and stores order context; Community Chat retains its own membership boundary.

## Explicitly not claimed complete

1. Two-account/two-device concurrency and recovery acceptance on real browsers/devices.
2. Media malware scanning, object lifecycle retention, signed URL expiry and deletion reconciliation.
3. Live TURN/STUN service, call quality telemetry, background/permission-denial testing and reconnect acceptance.
4. Remote push sender deployment, secret provisioning, durable scheduler activation and provider delivery evidence.
5. Full accessibility audit, screen-reader validation, low-bandwidth media testing and measured mobile performance.
6. Production database migration/RLS/grant reconciliation and outage/concurrency tests on a disposable PostgreSQL environment.

## Verification evidence

- RUN592 WebRTC signaling payload policy runtime tests: 12/12.
- RUN592 integrated Phase 6 closeout / Phase 7 start source gate: recorded in `scripts/check-run592-phase6-closeout-phase7-start.mjs`.
- Existing RUN591 messaging and notification regression gates remain in the static verification chain.

Phase 6 closure means source-level sequencing is complete, not that remote communication infrastructure is activated or production-certified. No production migration, push sender, scheduler, TURN secret, GitHub push or Vercel deployment is performed by this candidate.
