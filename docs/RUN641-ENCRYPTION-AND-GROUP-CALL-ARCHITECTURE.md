# RUN641 security architecture decision — E2EE and group calls

## Encryption decision

Do not implement a home-grown ratchet or mark current messaging as encrypted. The current persistence contract stores `gh_messages.body` and attachment metadata in server-readable form. The first safe deliverable is the protocol boundary and threat model in `RUN641-MESSAGING-LIFECYCLE-AND-SECURITY-2026-12-07.md`.

The next implementation must first select and pin a maintained audited protocol library compatible with the target browsers and Pi Browser WebView. It must cover device identity, signed/one-time prekeys, per-device sessions, group sender-key epochs, membership rotation, key-change warnings, encrypted attachments, backup/recovery and versioned downgrade-resistant envelopes. Do not invent a cryptographic primitive or store private keys in localStorage, IndexedDB without a device-key wrapping strategy, or the server database.

## Group-call decision

The existing `gh_call_sessions` table is intentionally a direct-call model (`caller_id`, `callee_id`) and the route enforces exactly two conversation members. Multiparty calls require an SFU, not a TURN-only configuration. The next implementation must provision an SFU provider, issue room-scoped short-lived tokens from a server route after active membership and block checks, and implement transactional participant admission/removal, room state, host controls, reconnect policy, limits, reporting and call history. Until those dependencies exist, do not relax the direct-call participant check.

## Security invariants

- No client-provided user ID is an authorization source.
- Membership and block/privacy checks happen at the server boundary and at scheduled delivery time.
- Group membership changes revoke future access and rotate group encryption epochs once E2EE exists.
- No successful UI state before durable server acknowledgement.
- No media/object deletion promise until the storage object lifecycle is independently verified.
