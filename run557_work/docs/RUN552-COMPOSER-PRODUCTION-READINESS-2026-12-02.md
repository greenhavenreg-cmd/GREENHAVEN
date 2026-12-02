# RUN552 — Composer production readiness

**Package:** `gh-connect@0.338.205`  
**Parent candidate:** RUN551 (`0.338.204`)  
**Status:** review candidate; production remains NOT APPROVED.

## Main post composer — 10 production-readiness controls

1. Offline state is initialized from the browser connection before the first interaction.
2. Publishing is blocked while offline until a durable server-backed outbox exists.
3. Offline messaging accurately says the draft remains on the device; it no longer promises automatic later delivery.
4. The publish action is disabled while offline and remains protected by the runtime guard.
5. Photo capacity is checked before an upload controller is allocated.
6. Excess selected photos are reported instead of silently discarded.
7. The photo batch is sliced to the exact remaining capacity before processing.
8. The textarea has a native `maxLength` tied to the shared post/story limit.
9. Existing state-level text truncation remains as a second guard.
10. Existing durable-media validation, account-switch cancellation, idempotent single-flight publishing, and Community target revalidation are retained and contract-checked.

## Poll composer — 10 production-readiness controls

1. Duplicate options are rejected case-insensitively after trimming.
2. Duplicate-option feedback is shown inline.
3. A synchronous ref prevents same-tick duplicate submission.
4. Question length is enforced natively and in state.
5. Option length is enforced natively and in state.
6. Editing controls are locked while the poll is being submitted.
7. The close action is locked during submission.
8. Online/offline transitions are tracked and the publish action is disabled offline.
9. Duration and audience controls expose their selected state through `aria-pressed`.
10. Network interruption is caught and the message warns users to check existing polls before retrying, reducing duplicate creation risk.

## Challenge composer — 10 production-readiness controls

1. A synchronous ref prevents same-tick duplicate launches.
2. Online/offline transitions are tracked.
3. Launch is disabled while offline.
4. The launch control exposes its busy state accessibly.
5. The close action is locked while submission is in flight.
6. Template selection exposes `aria-pressed`.
7. Template choices are locked while submitting.
8. Custom title has a native length limit matching the state guard.
9. Custom description has a native length limit matching the state guard.
10. Custom fields and invite-network control are locked while submitting.

## Existing Community work retained

RUN552 retains RUN550's 18/18 checks for Community destination normalization and stale-target rejection, media controls and accessibility, poll status normalization, event RSVP reconciliation and failure feedback, safe event links, resource touch targets and safe guideline fallbacks. It does not claim that every Community roadmap item is complete. Community membership and Community Chat participation remain separate; server-side authorization remains authoritative.

## Known boundary

Poll creation and feed announcement are two separate durable operations. If poll creation succeeds but feed-post creation fails, the UI now reports that split outcome accurately and warns against blindly creating another poll. This remains a non-atomic cross-domain workflow; RUN552 does not invent a rollback RPC or claim atomicity.

## Verification

- RUN552 composer/post/poll/challenge source contract: **27/27**.
- RUN550 composer/Community source contract: **18/18**.
- These are source-contract checks, not browser/device end-to-end tests.
- Workspace Node: `22.16.0`; project requirement: `^24.15.0`. Full prebuild, dependency-backed typecheck/lint, Next.js production build, live Testnet and two-account/device acceptance remain outstanding.
- No SQL migration, Supabase mutation, Git push, Vercel deployment or secret change was performed.
