# RUN553 — Composer and Community second-pass hardening

**Package:** `gh-connect@0.338.206`  
**Parent candidate:** RUN552 (`0.338.205`)  
**Accepted baseline:** RUN547 (`0.338.200`)  
**Status:** review candidate; production remains NOT APPROVED.

## Scope

A second-pass source audit of the full post composer and its adjacent Community creation workflows: empty-state entry, audience and Community destination, text entry, media admission, upload recovery, drafts, publish lifecycle, polls and challenges. This run adds ten audited controls to each of five relevant areas. These are source-backed implementation controls, not a claim that every wider Community roadmap item is complete.

## Main composer lifecycle — 10 controls

1. Closing the composer aborts its active media controller, clears upload progress and releases the publishing lock; this also handles successful post/story closes whose generation fence skips the submit handler’s `finally` cleanup.
2. External close requests are ignored while upload or publish is active; in-flight server writes are not abandoned through tab-change/transient-UI events.
3. Post text is locked once publishing begins, preventing the visible content from drifting away from the payload already being submitted.
4. The audience trigger exposes `aria-expanded` and an explicit controlled region.
5. Audience options expose `aria-pressed` and are disabled during publish.
6. The Community destination selector is locked during publish.
7. Poll creation cannot interrupt an active media upload or post publish.
8. Challenge creation cannot interrupt an active media upload or post publish.
9. Manual draft save confirms the saved draft can be read back before announcing success.
10. Autosave updates its saved timestamp only after the account-scoped draft can be read back.

## Media admission and recovery — 10 controls

1. Video MIME/type validation occurs before the upload controller is allocated.
2. The 40 MB video ceiling is checked before the upload controller is allocated.
3. Video metadata validation occurs before the upload controller is allocated.
4. Composer generation and active identity are rechecked after asynchronous metadata inspection.
5. Video selection is explicitly restricted to supported post/story modes.
6. Failed attachment entries remain visible while retry is in progress; retry no longer deletes the recovery item before success.
7. Successful photo retry clears only the matching failed attachment.
8. Successful video retry clears only the matching failed attachment.
9. Successful document retry clears only the matching failed attachment.
10. The final publish boundary continues to reject non-durable photo, video and document URLs.

## Community Board targeting — 10 controls

1. Community Board destinations are shown only when the established domain membership helper confirms membership.
2. The composer uses Community membership as the Board destination authority; it does not require or infer Community Chat participation.
3. Community options are deduplicated by canonical ID.
4. Community IDs are trimmed and bounded before rendering.
5. Community labels are trimmed and bounded before rendering.
6. Membership is resolved against the active authenticated identity.
7. A stale Community destination restored from a draft remains visibly marked unavailable rather than silently switching to Personal Feed.
8. The stale-target message tells the user how to resolve the target before publishing.
9. A stale target blocks publish readiness.
10. The selected Community is revalidated immediately before publish, while the server remains the final authorization authority.

## Poll creation — 10 controls

1. The poll API response must explicitly confirm `durable: true` before the composer proceeds.
2. Feed distribution is not attempted before durable poll confirmation.
3. A feed-announcement failure explicitly states that the poll may already exist and warns against blind duplicate creation.
4. Options are trimmed and deduplicated case-insensitively.
5. A synchronous single-flight ref prevents same-tick duplicate submission.
6. Both the tracked offline state and browser connection state block poll creation.
7. Question and option lengths have native browser limits.
8. Option count remains bounded to two through six in the UI.
9. Duration and audience controls expose selected state accessibly.
10. The local poll cache is updated only after feed distribution succeeds; it remains a cache, not the poll authority.

## Challenge creation — 10 controls

1. The server challenge record is created before its feed announcement.
2. If feed distribution fails, the client requests server-side cancellation of the just-created challenge.
3. Challenge launch is blocked while offline.
4. A synchronous single-flight ref prevents duplicate challenge launch.
5. Custom challenge titles require a minimum useful length.
6. Custom title and description have matching native and state-level length limits.
7. The invite-network control determines both server challenge visibility and feed audience.
8. UI copy states that rewards require separate server validation; it does not invent GHC balances.
9. Network/storage failures are caught and surfaced without a local success claim.
10. Template selection exposes accessible selected state.

## Canonical offline post boundary

The canonical `createPost` context method now fails closed if either the connection monitor or browser reports offline. It no longer writes a locally queued `create_post` action and returns `true`, which could make the composer close and imply that a post was published despite the absence of a durable server-backed outbox. This applies to all callers of the shared `createPost` method, not only the unified composer. Other offline queues in the application are unchanged.

## Draft lifecycle

Draft status is not advanced merely because the local-storage write helper returned an in-memory object. Manual save and autosave read the account-scoped draft back before reporting it as saved. If the user empties a previously populated draft in the active session, the stale saved draft is removed. The hydration guard avoids deleting a restored draft during the same render/effect cycle in which it is loaded.

## Verification

- RUN553 composer/Community second-pass source contract: **55/55**.
- RUN552 composer/poll/challenge source contract: **27/27**.
- RUN550 composer/Community source contract: **18/18**.
- RUN549 Home/Feed/Community source contract: **12/12**.
- RUN547 Discovery/Community source contract: **55/55**.
- RUN546 Discovery/Community depth source contract: **40/40**.
- RUN543 Community production source contract: **26/26**.
- RUN544 Community depth source contract: **37/37**.
- RUN542 Community experience source contract: **14/14**.
- RUN545 messaging production contract: **37/37** after repairing its historical hard-coded package-version assertion to check dynamic package/lock consistency.

The legacy RUN271 source assertion was also updated to test the new confirmed-member Community picker rather than its obsolete pre-membership-filter expression. The historical RUN545 package-version assertion was made release-version agnostic while retaining package/lock consistency checks. The complete `npm run verify:static` suite also passed **63/63 gates** after refreshing stale source assertions to match the current implementation and documenting the current release truth. These are source/static checks. They do not substitute for browser-level interaction, device upload testing, accessibility testing with assistive technology, or live server integration.

## Runtime and release boundary

The prebuild dry-run discovers **517 checks**. The workspace runtime is Node 22.16.0; the project requires Node `^24.15.0`, so full `npm run prebuild` refuses to execute. Full supported-runtime prebuild, dependency-backed TypeScript/lint checks, Next.js production build, live Testnet acceptance, two-account and device testing remain outstanding. No SQL migration, Supabase mutation, Git push, Vercel deployment or secret change was performed. Production remains **NOT APPROVED**. RUN547 remains the accepted source of truth; RUN553 is a review candidate until explicitly approved.
