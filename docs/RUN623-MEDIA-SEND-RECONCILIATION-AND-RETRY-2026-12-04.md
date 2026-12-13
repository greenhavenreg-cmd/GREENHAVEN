# RUN623 — Media Send Reconciliation and Retry

Date: 2026-12-04  
Base: RUN622 Social Reliability, Attachment Recovery and Accessibility  
Version: 0.338.236  
Status: source review candidate; not production-approved

## Problem found

`sendMediaMessage` previously returned `Promise<void>`. It resolved without a result both when the server rejected the media message and when the send threw. Callers therefore could not reliably distinguish a successful durable message send from a successful upload followed by a failed send.

## Changes

### Explicit media-send result

- `sendMediaMessage` now returns `Promise<boolean>`.
- It returns `true` only after the durable messaging API confirms success.
- Invalid media references, server rejection and exceptions return `false`.
- A caller-supplied client message ID is accepted and validated for bounded length.
- Retrying with the same client message ID updates the existing optimistic message rather than appending a duplicate local bubble.

### In-session attachment retry

- When an upload succeeds but message send fails, the screen retains the uploaded URL, filename, media kind, conversation ID and original client message ID in component state.
- A retry action appears only in the matching conversation.
- Retry reuses the already-uploaded media and the original client message ID; it does not upload the same file again.
- Retry state is removed only after the sender returns confirmed success.
- The retry area is announced with a polite live region and has a 44px minimum action target.
- Voice-note media sends use the same explicit result and retry path.

## Scope and limitations

This is an **in-session** retry mechanism. Pending retry metadata is not persisted across browser reloads, app restarts or device changes. It is not described as a durable offline queue. Implementing cross-session recovery requires a separate account-scoped persistence design, upload ownership/expiry checks, server reconciliation and a defined cleanup policy for orphaned media. No such persistence was introduced here.

The client message ID is passed to the existing durable messaging API as its idempotency key. Runtime server behaviour and duplicate replay semantics still require Testnet integration verification.

## Verification

- RUN623 media-send retry contract: 11/11.
- RUN622 social reliability/accessibility: 12/12.
- RUN621 message scroll/reader position: 9/9.
- RUN620 Community/Profile UX: 13/13.
- RUN616 Community Chat membership automation: 12/12.
- RUN545 Messaging production: 37/37.
- RUN543 Community production: 26/26.
- RUN544 Community depth: 37/37.
- RUN554 Profile production readiness: 80/80.
- RUN557 Profile/Community production hardening: 61/61.

These are focused source-contract suites, not a complete prebuild or runtime certification.

## Release boundary

- No SQL migration was added or applied.
- No database mutation, GitHub push, Vercel deployment or Mainnet operation was performed.
- Full dependency-backed TypeScript, ESLint, full prebuild and Next.js build remain outstanding under Node 24.15.0.
- Testnet must verify send idempotency, failure/retry replay, conversation membership and attachment access before production approval.
- Production remains NOT APPROVED pending operator Testnet receipt, migration verification where applicable, and supported runtime build evidence.
