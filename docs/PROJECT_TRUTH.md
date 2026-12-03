# Current project truth — 0.338.222 RUN569 (2026-12-03)

**Current status:** **NOT APPROVED**

**Current package candidate:** `gh-connect@0.338.222`  
**Current source version:** `0.338.222`  
**Authoritative user-supplied baseline:** RUN547 (`0.338.200`)  
**Working parent candidate:** RUN568 (`0.338.221`)

## RUN569 — Deno Edge Function / Next.js TypeScript boundary repair

RUN569 addresses the next Vercel type-validation failure: the Next.js TypeScript project attempted to resolve the Deno Edge Function's `web-push` bare import, even though its existing `deno.json` pins that import to `npm:web-push@4.0.0`. The exact Edge Function directory is now excluded from the Next.js TypeScript project, leaving Deno's import map responsible for that runtime. No TypeScript strictness or module-resolution setting is weakened, and no push worker runtime behavior changes. RUN547 remains accepted; RUN569 is a review candidate; production NOT APPROVED. See `docs/RUN569-DENO-EDGE-TYPESCRIPT-BOUNDARY-2026-12-03.md`.

## Previous candidate — RUN568

RUN568 corrected the Web Crypto `BufferSource` mismatch by copying AES-GCM inputs into owned `ArrayBuffer` instances. See `docs/RUN568-WEBCRYPTO-BUILD-REPAIR-2026-12-03.md`.

## RUN567 — Notification activation readiness and worker retry safety

RUN567 caps each push-worker invocation at 20 outbox rows, separates permanent local/data faults from transient provider/network failures, and requires a bounded explicit Bearer credential. The read-only connected Supabase audit found one project (`jhlsjnmfpakvibuuoygx`) with 247 migration records ending at `20261126161651`; the RUN566 social pagination migration is absent, push tables are absent, no Edge Functions are deployed, and `pg_cron`/`pg_net` are not installed (Vault is installed). The project is not identified as Testnet or Mainnet, so migration reconciliation cannot safely be finalized and no hosted change was made. Deno and Supabase CLI are unavailable in the workspace; no Deno lockfile or deployment is claimed. See `docs/RUN567-NOTIFICATION-ACTIVATION-READINESS-2026-12-03.md`. RUN547 remains accepted; production NOT APPROVED.

## RUN566 — Notification history, remote delivery and device isolation

RUN566 adds a complete Load older experience across the canonical unified inbox and announcement source, with social/economy keyset pagination as fallback when the unified source is unavailable. Social pagination uses a deterministic `(created_at, id)` cursor that preserves exact PostgreSQL sub-millisecond timestamps; older rows survive routine refreshes and are cleared on account changes. The remote-push path now has a Supabase Edge Function sender using pinned `web-push@4.0.0`, encrypted subscription-secret decryption, VAPID pair validation, provider endpoint allowlisting, bounded outbox claims, retries and permanent/gone handling. Settings now provides explicit per-device remote-push opt-in/out and category synchronization. Account-switch reconciliation releases the browser endpoint from its previous account, retries on reconnect/focus and fails closed at logout when a local subscription cannot be revoked. Aggregate outbox status metrics, a durable worker heartbeat, an internal worker proxy and a separate Vault-backed Supabase Cron scheduler proposal are added. The app requires a recent scheduler heartbeat before reporting remote delivery as ready; the sender remains disabled by default and requires an unapplied push proposal, deployed worker, secrets and a production scheduler. Additive social-pagination migration source is present but unapplied. Two-device acceptance harness is added but not run. RUN566 source checker passed 112/112, push-envelope/VAPID runtime test passed 14/14, history-cursor runtime test passed 6/6, full static verification passed, and the prebuild dry-run discovered 536 checks; supported Node 24.15.0 semantic typecheck/lint/build, Deno lockfile/check and live device acceptance remain outstanding. RUN547 remains accepted; production NOT APPROVED.

## RUN565 — Notification system second-pass hardening

RUN565 corrects a confirmed mark-all gap: the bell now calls the economy store's server-side mark-all operation instead of marking only the economy rows present in the currently loaded page. Unified, social, economy and announcement read routes now have explicit user-scoped read throttles; social and announcement mutations reject malformed JSON/IDs; list cursors are validated; the economy list supports a bounded timestamp+ID keyset cursor; and announcement mark-all enumerates active announcements in bounded pages rather than silently stopping at the first 50. Push registration no longer unsubscribes a previously existing browser subscription when the server-side upsert fails. The capability model now truthfully reports subscription-management endpoints as present while keeping remote push delivery disabled. The bell uses the exact canonical unified unread count instead of undercounting after its visible page cap. The service worker removes legacy GreenHaven static caches and tolerates malformed client URLs during notification-click handling. No schema or migration changes. Full dependency-backed typecheck, lint, production build and live multi-device delivery tests remain outstanding; production remains NOT APPROVED and RUN547 remains accepted.

## RUN564 — Notification centre production hardening

RUN564 records the availability of the unified, social, economy and system-announcement notification stores independently. The bell now discloses partial outages and accurately distinguishes checking, synced, partial sync, offline saved activity and unavailable states rather than displaying “Up to date” after a partial refresh. Existing durable-row retention, account-switch invalidation, authenticated read endpoints, mark-all single-flight behaviour and sanitized deep links remain intact. Source contract: 120/120; source-health runtime invariants: 15. `npm run verify:static` passed and the prebuild dry-run discovered 532 checks. Remote push is not declared operational from endpoint presence alone. Full Node 24.15.0 typecheck, lint, Next.js build and browser/device acceptance remain outstanding. RUN547 remains accepted; RUN564 is a review candidate only; production remains NOT APPROVED.

## RUN563 — Six-digit transaction PIN UX and recovery hardening

RUN563 introduces a shared accessible six-digit PIN input used by withdrawal PIN setup, change and recovery-reset flows. Each field is concealed by default, has its own explicit show/hide control, accepts digits only, enforces a six-character maximum, disables interaction while a sensitive request is in flight, and explains that revealing a PIN should only be done when the screen is private. Lock expiry is surfaced without exposing any PIN material.

The existing server authority remains intact: the withdrawal PIN is six digits, weak patterns are rejected server-side, attempts are durably counted and locked, PIN hashes remain server-side, and request-bound withdrawal proofs remain bound to the authenticated user and idempotency key. Crucially, source inspection confirms this PIN currently protects Pi withdrawals; other transaction types are not represented as PIN-protected until their own authorization routes are integrated. Recovery continues to use its existing hashed-answer and atomic reset flow. RUN563 source contract: 100/100 controls. Full Node 24.15.0 semantic typecheck, lint, production build and live Testnet/device acceptance remain outstanding. RUN547 remains accepted; RUN563 is a review candidate only; production remains NOT APPROVED.

## RUN562 — Onboarding and device PIN production hardening

RUN562 uses the supplied mobile recording to address the device-unlock screen and the complete onboarding flow. New local device PINs are exactly four digits, hidden by default with an explicit accessible reveal control, confirmed on setup and guarded against duplicate auto-submit. The no-PIN Pi continuation path remains usable. The salted local hash, failed-attempt backoff and Pi re-authentication boundary are preserved; the PIN is not server authentication or financial authorization.

The five-step onboarding flow now has accessible progress labels, single-flight step persistence, reliable draft saving on early entry, optional/deselectable connection goals, optional interests capped at twelve, validated durable avatar uploads (image type and 10 MB source cap), a more complete final review, and explicit birth-date privacy in the preview. RUN562 source contract: 110/110 controls; device-PIN runtime test: 15 invariants. Node 24.15.0 semantic typecheck, lint, Next.js build and physical-device/Testnet acceptance remain outstanding. RUN547 remains accepted; RUN562 is a review candidate only; production remains NOT APPROVED.

## RUN561 — Membership benefit integration and tier-policy consolidation

RUN561 centralizes the numeric Free/VIP/VVIP limits in the shared membership policy and adds an authenticated `GET /api/membership/benefits` endpoint. The endpoint reads the requesting account's durable entitlement, resolves expiry and compensation rules, and projects included benefits, rollout state, usability, plan limits and the VVIP-superset invariant. It does not accept client-supplied identity or tier claims.

The Community audit preserves owner/moderator role boundaries and Community ≠ Chat separation. Benefits without complete durable consumers remain disabled; unfinished utilities remain fail-closed. RUN561 source contract: 130/130; policy runtime test: 25 invariants. Node 24.15.0 semantic typecheck, lint, Next.js build and live acceptance remain outstanding. This candidate does not establish production readiness. RUN547 remains the accepted baseline; RUN561 is a review candidate only.

## RUN560 — Membership entitlement hardening and Rewards build regression repair

RUN560 fixes the exact Rewards type-contract failure from the supplied Vercel log by resolving server achievement IDs against the canonical achievement catalogue and returning complete `AchievementDefinition` rows with validated unlock timestamps. It also introduces server-side feature-level membership privilege checks against durable entitlements and the shared pure tier-entitlement catalogue, and applies the VVIP `creator_business_tools` privilege to optional business-page messaging before any GHC debit. The Membership screen now labels every plan privilege by rollout state, suppresses links to not-yet-enabled destinations, and requires explicit acknowledgement before purchase. Unsupported utility effects remain fail-closed; basic messaging remains free.

**Verification:** RUN560 source contract 120/120; shared entitlement catalogue runtime test 30 invariants; full `npm run verify:static` passed; prebuild dry-run 525 checks; compatibility, static, project-truth, release-hygiene, documentation-hygiene and dependency-lock checks are recorded in the RUN560 worklog. The workspace runs Node 22.16.0 and has no installed dependencies, while the project requires Node `^24.15.0`; a supported-runtime Next.js build/typecheck/lint and live Testnet/device acceptance remain outstanding. RUN547 remains the accepted baseline; RUN560 is a review candidate and production remains NOT APPROVED. No Git push, Vercel deployment, Supabase mutation, migration application or secret change was performed.

## RUN559 — Membership production second pass and Vercel build-root repair

RUN559 isolates optional client membership-cache synchronization from the authoritative server status read; makes recovery success conditional on a non-degraded status refresh confirming the recovered VIP/VVIP tier; reports the actual recovered payment source; validates bounded lifecycle IDs, timestamps and source labels; cleans status-message timers; and improves Membership activity empty states, plan search/reset, result announcements, plan tabs, benefit expansion and FAQ semantics. It also aligns the package `vercel-build` script with the repository's preparation/build flow and adds a root guard that explains when Vercel is building from the wrong Root Directory. The uploaded source tree has `app/page.tsx` at repository root; the Vercel project setting and supplied commit `ac534e6` still need confirmation.

**Verification:** RUN559 focused Membership/build contract 80/80; existing RUN558/557/556 checks, static verification, lock integrity, documentation hygiene and release hygiene are recorded in the RUN559 worklog. Workspace Node 22.16.0 is below the project's required Node `^24.15.0`, so dependency-backed production build/typecheck/lint and live Testnet/device acceptance remain outstanding. RUN547 remains the accepted user-designated baseline; RUN559 is a review candidate and production remains NOT APPROVED. No Git push, Vercel deployment, Supabase mutation, migration application or secret change was performed.

## RUN558 — Rewards deep hardening and Community build repair

RUN558 fixes the declaration-order TypeScript error in `premium-community-hub.tsx` by declaring the viewer identity before its memoized Board projection. It also hardens Rewards Centre history pagination against malformed, repeated and non-advancing cursors; validates and deduplicates server ledger rows; bounds achievement hydration to durable, well-formed unlocks; prevents a false empty achievement state while hydration is in progress; improves keyboard tab focus and panel semantics; and requires durable post-reward analytics for the matching post before displaying funded reward values. Allocation percentages are shown only when non-negative creator/curation values reconcile within the reported total.

**Verification:** RUN558 focused contract 72/72; full `npm run verify:static` passed; prebuild dry-run discovered 522 checks; three modified TSX files had zero syntax-transpilation diagnostics; release hygiene 17/17, project truth 11/11, Run #301 20/20, Priority 3 Rewards 24/24, RUN483 14/14, documentation hygiene and dependency-lock integrity passed. Actual `npm run prebuild` stopped before running checks because the workspace Node is 22.16.0, below required Node 24.15.0. A supported-runtime dependency-backed build/typecheck/lint and live deployment acceptance remain outstanding. RUN547 remains the accepted user-designated baseline; RUN558 is a review candidate and production remains NOT APPROVED.

## RUN557 — Profile and Community production hardening

RUN557 fixes the feed pagination build failure by consuming the actual structured cursor contract (`before` and `beforeId`) with safe-integer, positive timestamp and non-empty ID checks. It also hardens profile membership input bounds and viewer fencing; Community Board cursor validation and non-advancing pagination; filtered Board empty states and accessible sort/filter state; draft-preserving discussion and announcement publishing; event and resource HTTPS link validation; member-directory raw-offset pagination, abort/request/community fencing and retryable unavailable state; and explicit tri-state Community Chat access verification. Community membership remains separate from Chat enrollment.

**Verification:** RUN557 focused source contract 61/61; full `npm run verify:static` passed; prebuild dry-run discovered 521 checks; project truth 11/11, release hygiene 17/17 and Run #301 20/20; dependency-lock integrity and documentation hygiene passed; edited TSX syntax transpilation passed. The provided Vercel log confirms the optimized compilation succeeded before TypeScript failed at the string/object cursor mismatch; this source candidate corrects that exact mismatch. A supported-runtime dependency-backed build/typecheck/lint and live Testnet/device acceptance are still required. RUN547 remains the accepted user-designated baseline; RUN557 is a review candidate and production remains NOT APPROVED.

## RUN556 — Profile Community and Dashboard deep hardening

RUN556 expands the Profile → Communities section with a typed conversation-row boundary, invalid-ID rejection, canonical membership projection, memoized/deduplicated results, a bounded 50-item profile view, six-item preview with expand/collapse, and distinct loading, missing-identity and confirmed-empty states. Community membership and Community Chat enrollment remain separate. The Dashboard overlay now has a labelled modal, initial focus, Tab containment, Escape handling, background scroll lock and focus restoration.

**Verification:** RUN556 focused source contract 20/20. Full supported-runtime build/typecheck/lint and live Testnet/device acceptance remain outstanding. RUN547 remains the accepted user-designated baseline; RUN556 is a review candidate and production remains NOT APPROVED.

## RUN549 — Home, Feed and Community hardening

RUN549 repairs the reported Community join-request TypeScript error by adding typed `pendingJoinRequests` metadata to the Community-capable `Conversation` model. It keeps the active-member list and Chat participant boundary separate, assigns only canonical member role literals, and normalises/deduplicates/bounds moderator request-cache values.

Home/Feed improvements include invalidating stale pagination when filters change, releasing stale load locks, resetting the page window, bounding local and externally dispatched search to 120 characters, deduplicating merged post sources, rejecting malformed IDs, validating pagination cursors, surfacing retryable load-more errors and clearing search during Reset All.

The source migration inventory is not evidence of applied migrations. The cumulative Community production matrix remains eight areas × ten controls (80 controls): directory/discovery; membership/invitations; detail hub; board/announcements; Chat boundary; polls; events/resources; members/governance. RUN549 adds focused request-cache and membership typing safeguards without claiming those retained controls as newly implemented features.

**Verification:** RUN549 focused contract 12/12; RUN548 build-repair 8/8; RUN547 Discovery/Community 52/52; RUN543 Community 26/26; RUN544 Community 37/37; RUN545 Messaging 37/37; RUN542 Community experience 14/14. Documentation hygiene passed; project-truth check 11/11; release hygiene 17/17; dependency lock integrity passed; migration inventory synchronized (254 files). Prebuild dry-run discovered 514 checks (dry-run only). Full `npm run verify:static` was attempted but exceeded the local execution time limit before its final summary; a complete green run is not claimed. TypeScript/TSX syntax transpilation passed for the three changed TS/TSX files, not a dependency-backed typecheck.

**Runtime:** workspace Node 22.16.0; project requires Node 24.15.0 or later within Node 24. Dependency-backed TypeScript, lint, and Next.js production build remain outstanding. The project runtime requirement is `^24.15.0`.

**Release boundary:** no SQL migration, Supabase mutation, Git push, Vercel deployment or secret change. Production remains **NOT APPROVED**. This source-only verification does not establish a successful supported-runtime production build, live Testnet acceptance or device/two-account acceptance. RUN547 remains the accepted source archive; RUN549, RUN550, RUN551, RUN552, RUN553 and RUN554 are review candidates until explicitly accepted.

## RUN550 — Composer and Community hardening

RUN550 repairs the Pass 40 navigation truth mismatch by documenting the already-canonical six-item navigation contract; it does not change navigation IDs or order. The unified composer now relies on one dialog focus/scroll lifecycle, normalises and deduplicates Community targets, blocks stale Community targets at publish time, guards media controls during busy states, improves pasted-photo limit feedback and accessible media/character-count controls. Community feature surfaces now deduplicate and bound poll options, fail closed on unknown poll statuses, reconcile event RSVP state with refreshed server props, report RSVP failures, expose pressed state, improve resource touch targets and safely handle malformed guideline category/priority values.

**Verification:** Pass 40 feed reconciliation 12/12; RUN550 composer/Community hardening 18/18. The full prebuild suite is configured for 515 checks; only the focused checks listed here have been executed in this workspace so far. The full supported-runtime production build remains outstanding.

## Canonical navigation

The visible six-item bottom navigation remains: Home · Discover · Messages · Communities · Cart · Profile. Matches remains available as a secondary/deep-link tab; Wallet remains an overlay. The canonical IDs are maintained in `lib/navigation/destinations.ts` and are not duplicated as a second router.

## RUN551 — Poll status prebuild assertion repair

The reported Vercel failure at prebuild check 74/515 was caused by a stale regex assertion in `scripts/check-phase3-community-poll-accessibility.mjs`. The PollCard implementation already trims and lowercases string status values, allows only `active`, `closed`, `draft` and `archived`, maps unknown/malformed values to `unavailable`, and gates voting on normalized active status plus a callable handler. The checker expected an obsolete declaration shape. RUN551 updates the assertion to verify the actual implementation contract; no runtime poll behavior or database authority changed.

**Verification:** Community poll accessibility 10/10; project truth 11/11; dependency lock integrity passed. The full prebuild could not be run locally because this workspace uses Node 22.16.0 while the project requires Node `^24.15.0`. No dependency-backed production build, Supabase operation, migration application, Git push or Vercel deployment is claimed.


## RUN552 — Composer, poll and challenge production readiness

RUN552 continues the post composer audit. The main composer now initializes its offline state before first interaction, blocks offline publishing with an accurate on-device-draft message instead of promising a nonexistent automatic outbox, checks remaining photo capacity before creating an upload controller, reports excess selected files, bounds the processed selection, and applies the shared post/story text limit through the native textarea `maxLength` attribute as well as the state update. Existing account-switch cancellation, durable-media publish checks, community-target revalidation, account-scoped drafts and single-flight/idempotent post requests remain in force.

Poll composition now rejects case-insensitive duplicate options, uses synchronous single-flight protection, applies native text limits, locks fields and close controls while publishing, tracks online/offline changes, exposes duration/audience selection through `aria-pressed`, catches interrupted publishing and avoids directing users to a nonexistent draft when the feed announcement fails. Challenge composition now uses synchronous single-flight protection, live online/offline state, disabled offline launch, locked fields during submission and accessible selected template state. Custom challenge fields have native length limits.

**Verification:** RUN552 focused contract 27/27; RUN550 composer/Community contract 18/18. These are source-contract checks, not browser or end-to-end tests. The workspace runtime is Node 22.16.0 while the project requires Node `^24.15.0`; full prebuild, dependency-backed typecheck/lint/build, device and Testnet acceptance remain outstanding. No migration or remote operation was performed. RUN547 remains the accepted user-designated source; RUN552 is a review candidate only.

## RUN553 — Composer and Community second-pass hardening

RUN553 continues from RUN552 and fixes deeper lifecycle and authority gaps found in the actual post composer flow. Video type, size and metadata checks now happen before the single active upload controller is allocated, preventing invalid files from leaving a stale upload slot. Failed attachment retry entries remain available until a durable upload succeeds. Closing the composer aborts active media work and clears stale progress, while external close requests cannot interrupt an active upload or publish. Poll and challenge launch controls cannot interrupt an active composer operation. Post text and audience controls lock during submission, and audience controls expose expanded/pressed accessibility state.

Community Board destinations are now limited to confirmed domain members, using the established Community membership authority rather than Chat participation. Community and Chat remain separate. Drafted Community targets that are no longer available remain visibly marked unavailable and block publishing until the user chooses a valid destination; they do not silently fall back to Personal Feed. Membership is rechecked immediately before publish and remains server-authorized.

The canonical `createPost` pipeline now fails closed when the connection is offline and no longer places posts in a local-only `create_post` queue that could be mistaken for a published post. Poll creation requires explicit `durable: true` confirmation before the feed announcement step. Manual and automatic draft-save status is advanced only after the draft can be read back from account-scoped storage. Emptying a previously populated composer removes its stale active draft.

**Verification:** RUN553 focused composer/Community second-pass contract 55/55; RUN552 composer contract 27/27; RUN550 composer/Community 18/18; RUN549 Home/Feed/Community 12/12; RUN547 Discovery/Community 52/52; RUN546 Discovery/Community depth 40/40; RUN543 Community production 26/26; RUN544 Community depth 37/37. RUN545 messaging contract passed 37/37 after its historical package-version assertion was made release-version agnostic while retaining package/lock consistency checks. The full `npm run verify:static` suite passed 63/63 gates. Prebuild dry-run discovered 517 checks; execution is blocked by the workspace Node 22.16.0 versus required `^24.15.0`. These are source/static checks, not browser/device tests.

**Runtime and release boundary:** workspace Node 22.16.0; project requires `^24.15.0`. Full prebuild, supported-runtime typecheck/lint/Next build and live Testnet/two-account/device acceptance remain outstanding. No SQL migration, Supabase mutation, Git push, Vercel deployment or secret change. RUN547 remains accepted; RUN553 is a review candidate.


## RUN554 — Profile and user-profile second-pass production readiness

RUN554 (`0.338.207`) audits the owner profile surface from the profile card through Posts, Media, Listings, Communities and About. It corrects the Communities tab's data-slice wiring, includes PDF documents in the media grid and distinguishes media loading/partial-read failures from a confirmed empty state, prevents stale marketplace listing results crossing account switches, makes listing currency/status fallbacks explicit, hardens profile/content pagination cursors and single-flight behavior, keeps identity results, professional identity and achievements in the private Dashboard rather than the social profile header, refreshes idle professional identity drafts safely, exposes an achievements retry state, and clamps reputation progress to accessible meter bounds. The release adds 80 documented profile production-readiness controls and a focused static contract.

**Verification boundary:** source-contract checks and syntax transpilation only; full supported-runtime prebuild, dependency-backed typecheck/lint/Next build, browser/device and live Testnet acceptance remain outstanding because this workspace is Node 22.16.0 while the project requires Node `^24.15.0`. No SQL migration, Supabase mutation, Git push or Vercel deployment. Production remains **NOT APPROVED**. RUN547 remains the accepted user-designated source; RUN554 is a review candidate only.


## RUN555 — Profile post-card and editor hardening

RUN555 preserves the optional viewer saved-state field through both initial and paginated profile timeline mapping, then passes that state into the canonical owner post card. Profile engagement events can therefore update the saved indicator without replacing the durable save mutation owner. The Edit Profile sheet now exposes modal dialog semantics, labelled title, keyboard focus containment, Escape handling that respects in-flight saves, and focus restoration.

**Verification:** RUN555 focused contract 20/20; RUN554 profile contract 80/80; Phase 3 Profile 16/16; Phase 4 Identity Snapshot 8/8; Phase 6 Profile Performance 23/23; Phase 7 Premium Profile 9/9; Phase 8 Profile & Matching 14/14; Social Story/Profile Media 13/13. Full supported-runtime build remains pending Node `^24.15.0`; this candidate does not change the accepted RUN547 baseline or production approval status.
