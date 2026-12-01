> Latest generated review candidate: `gh-connect@0.338.196` / RUN543 (1 December 2026), derived from RUN542. It refines Communities navigation, mobile layout and long-list rendering. It is not deployed and does not replace the user-designated RUN529 source of truth unless accepted.

# GreenHaven GH-CONNECT — RUN543 Community Production Readiness

**Package candidate:** `gh-connect@0.338.196`  
**Candidate:** RUN543 — Community Production Readiness  
**Baseline:** RUN542 (`0.338.195`)  
**Current source version:** `0.338.196`

RUN543 builds on RUN542 with server-authoritative active-versus-pending join handling, explicit separation between Community membership and Chat membership, a durable outgoing join-request inbox with cancellation, verified manager event/resource publishing forms, future-date validation, and server-confirmed RSVP cancellation. It also narrows Community conversation classification so ordinary named group chats do not appear as Communities. Existing directory navigation, moderation, invitations, pagination, and stable scrolling remain preserved. Community-wide group calls remain out of scope pending an SFU architecture.

Focused RUN543 source contract: 26/26. Full static verification, dependency-backed build and Android/Pi Browser acceptance remain pending. See `docs/UPGRADE-WORKLOG-0.338.196.md`.

---

> Latest generated review candidate: `gh-connect@0.338.194` / RUN541 (1 December 2026), derived from RUN540. It strengthens direct voice/video calling but remains gated until TURN infrastructure and server-only credentials are configured. It is not deployed and does not replace the user-designated RUN529 source of truth unless accepted.

# GreenHaven GH-CONNECT — RUN541 Direct Voice/Video Calling Foundation

**Package candidate:** `gh-connect@0.338.194`  
**Candidate:** RUN541 — Direct Voice/Video Calling Foundation

**Package:** `gh-connect@0.338.194`
**Baseline:** RUN540 (`0.338.193`) review candidate
**Candidate:** RUN541 — Direct Voice/Video Calling Foundation
**Current source version:** `0.338.194`
**Status:** Source candidate only; production remains **NOT APPROVED**.

## Summary

RUN541 improves direct voice/video call eligibility, WebRTC signaling recovery, microphone/camera permission cleanup, camera switching, connected-call duration and server-synced call history with device-local fallback. Live media remains disabled until a real Coturn relay and server-side Vercel credentials are configured. No deployment or secret mutation was performed. See `docs/UPGRADE-WORKLOG-0.338.194.md`.

Focused RUN541 source contract: 18/18. Full static verification, dependency-backed build, two-device TURN/WebRTC tests and Android/Pi Browser acceptance remain pending. RUN540's compact Messages header remains part of this candidate.

## Verification

`npm run verify:static` did not complete: the run exceeded the five-minute execution limit during later regression checks. Earlier checks, including release integrity, passed. The complete production build and device-level Android/Pi Browser acceptance must still be run under Node.js 24.15.0.

## RUN534 — Curation Reward Consent and Interaction Reliability

RUN534 audits the curation path end-to-end and corrects two misleading behaviours. The live Testnet database confirms that direct curation GHC issuance is intentionally locked by the Daily-Claim-only policy; only balance-funded redistribution is supported as a possible GHC movement path. A curation upvote now requires an explicit, per-vote opt-in before any wallet-funded redistribution can run. The opt-in clearly discloses the exact amount deducted from the voter’s available GHC balance. Curation tray dismissal now responds to outside taps, Escape, and switching to like/comment/save/share, and its entrance is fade-only rather than book-like.

**Package:** `gh-connect@0.338.187`
**Current source version:** `0.338.187`
**Candidate:** RUN534 — Curation Reward Consent and Interaction Reliability
**Parent baseline:** RUN533 (`0.338.186`), derived from the user-designated RUN529 archive
**Status:** Source candidate only. Production remains **NOT APPROVED**.

---


## RUN533 — Registration Completion and Daily Welcome Sequencing

RUN533 repairs the final registration action so a durable server confirmation immediately advances the active authentication lifecycle into the app. Optional in-memory domain readiness no longer blocks a server-confirmed completion, and a bounded timeout makes stalled requests retryable. The once-daily welcome modal now takes priority over the daily GHC claim prompt; the claim entry point becomes available after the welcome is dismissed. Existing identity verification, wallet/reward authority and ledger protections remain unchanged.

**Package:** `gh-connect@0.338.186`
**Current source version:** `0.338.186`
**Candidate:** RUN533 — Registration Completion and Daily Welcome Sequencing
**Parent baseline:** RUN532 (`0.338.185`), ultimately based on user-designated RUN529 (`0.338.182`)
**Status:** Source candidate only. Production remains **NOT APPROVED**.

---


## RUN532 — Wallet and Welcome Experience Refinement

RUN532 reorganizes the wallet around the authoritative available-balance hero, with primary actions and a concise recent-activity preview for transfers, received credits, pending entries and payment records. Full history remains accessible through the existing history workflow; GHC and Pi records stay on separate rails. Secondary information is moved behind an expandable insights area or existing titled wallet destinations. The welcome presentation is neutral: provider-specific authentication remains behind the sign-in UI, with no provider branding or technical diagnostics displayed. An authenticated daily welcome moment appears when a user reaches Home, once per local calendar day per account. No authentication, authorization, ledger, payout, withdrawal, payment or database behaviour was changed.

**Package:** `gh-connect@0.338.185`
**Current source version:** `0.338.185`
**Candidate:** RUN532 — Wallet and Welcome Experience Refinement
**Parent baseline:** user-designated RUN529 archive (`0.338.182`); prior RUN530/RUN531 derivatives were not used as source authority
**Status:** Source candidate only. Production remains **NOT APPROVED**.

## RUN506 — Direct-call control state and accessibility

Direct-call controls now reset microphone and camera toggle state when a new call session begins, preventing a previous call's local UI state from leaking into the next call. Microphone/camera toggles expose their pressed state to assistive technology, and call-phase updates are announced through a polite live region. This is a client-side control/accessibility repair; it does not alter call signaling, authorization, media transport or financial flows. See `docs/RUN506-DIRECT-CALL-CONTROL-STATE-2026-11-28.md`.


## RUN505 — Conversation inbox outage integrity

The authenticated messaging inbox now treats failures in membership, conversation, member-preference, and unread-count reads as request failures instead of silently returning an empty or partially populated inbox. Production without a configured durable messaging store fails closed. A genuinely empty inbox remains valid. See `docs/RUN505-CONVERSATION-INBOX-OUTAGE-INTEGRITY-2026-11-28.md`. No financial authority, Pi, GHC, curation settlement, or SQL migration behavior changed.


**Historical RUN506 package:** `gh-connect@0.338.177`
**Historical RUN506 source version:** `0.338.177`
**Historical candidate:** RUN506 — Direct-call control state and accessibility
**Candidate archive:** `GREENHAVEN-0.338.176-RUN504-NOTIFICATION-PRESENCE-RELIABILITY-2026-11-28.zip`
**Status:** Source candidate only.
Production status: **NOT APPROVED**.

## RUN504 — Notification and messaging reliability

Unified and social notification count/list endpoints now return HTTP 503 when their durable stores are unavailable instead of presenting an empty list or zero unread count as a successful response. Social notification responses are private and non-cacheable. The app shell preserves last-known navigation attention counts through transient server errors. Messaging presence reports durability only when the database write succeeds; development-only in-memory fallback is explicitly non-durable, and production remains fail-closed.

RUN503 Discover Events and Services integration remains included. Events and Services use authenticated durable directories, service selection opens the exact Marketplace listing, and RSVP changes only after durable server confirmation.

No database migration, Pi payment, GHC ledger, withdrawal, membership, referral, reward formula or curation settlement change was made in RUN504.

See `docs/RUN504-NOTIFICATION-OUTAGE-PRESENCE-DURABILITY-2026-11-28.md`, `docs/CURRENT-SOURCE-OF-TRUTH-2026-11-28.md` and `docs/UPGRADE-WORKLOG-0.338.176.md`.

## RUN461 — Reward Claim Response Integrity

RUN461 tightens the authoritative GHC reward claim and GHC membership purchase boundaries, including strict nested spend and active-entitlement response validation. A claim RPC response is accepted only when it explicitly reports success and includes a valid idempotency flag, bounded transaction ID and positive finite amount. Incomplete or malformed success responses are treated as unavailable/ambiguous and can be safely retried through the existing database idempotency path. Matured Daily Claim candidates are validated for owner, ID, amount, timestamp and metadata before claim RPC invocation. No reward formula, eligibility, 48-hour maturity, settlement, ledger authority or SQL migration changed.

See `docs/RUN461-REWARD-CLAIM-RESPONSE-INTEGRITY-2026-11-27.md`, `docs/CURRENT-SOURCE-OF-TRUTH-2026-11-27.md` and `docs/UPGRADE-WORKLOG-0.338.173.md`.


## RUN462 / RUN463 — production-grade UX and money-action hardening

RUN462 bounded client requests and chunk-load recovery. RUN463 adds a shared dialog accessibility hook (Escape, focus trap/restore, scroll lock), dialog semantics for Creator Studio, profile preview, post options, Get GHC and stories, payload-bound withdrawal idempotency with inline address validation, double-start protection for GHC packs and cross-method membership purchases, assertive error toasts, `type="button"` on 100 form-free buttons and a 16px touch-input baseline. See `docs/RUN462-PRODUCTION-GRADE-AUDIT-2026-11-27.md` and `docs/RUN463-DIALOG-AND-MONEY-UX-BASELINE-2026-11-27.md`. No version bump, migration or economics change.

## RUN464 — sheet accessibility and money-action guards

The shared dialog hook now covers the Withdraw, Send/Receive/Request GHC, Share, Create, Confirmation, payment/transaction detail, Create group and Report sheets. GHC request Pay/Cancel and reserved-earnings release have synchronous double-tap guards. See `docs/RUN464-SHEET-A11Y-AND-ACTION-GUARDS-2026-11-27.md`. No version bump, migration or economics change.

## RUN465 — overlay semantics and control labels

Stack-aware dialog hook, 16 more overlays on it (including profile preview and the PIN sheet), a fix for duplicate JSX attributes in the story overlays, accessible names for 54 form controls and a 10px text floor. See `docs/RUN465-OVERLAY-SEMANTICS-AND-CONTROL-LABELS-2026-11-28.md`.

## RUN466 — search and notification keyboard model

Shared tabs keyboard helper for the notification bell and global search, a real combobox for the discovery search bar, announced search results and correct singular/plural count labels. See `docs/RUN466-SEARCH-NOTIFICATION-KEYBOARD-2026-11-28.md`.

## RUN467 — keyboard-reachable cards and notification sections

Discovery cards and the clickable image fallback are keyboard activatable through a shared helper, four unlabeled controls gained names, and the notification bell groups threads under Today / Yesterday / Earlier headers and renders them 30 at a time. See `docs/RUN467-KEYBOARD-CARDS-AND-NOTIFICATION-SECTIONS-2026-11-28.md`.

## RUN469 — overlay hook and search input polish

Join picker, intent picker and GHC spend confirmation use the shared dialog hook; message search handles Escape; all search fields show a Search key on mobile. See `docs/RUN469-OVERLAY-HOOK-AND-SEARCH-INPUT-2026-11-28.md`.

## RUN468 — touch-target expansion

45 small icon buttons keep their look but gain an invisible 44px hit area via `.gh-hit-44`. See `docs/RUN468-TOUCH-TARGET-EXPANSION-2026-11-28.md`.

## RUN470 — money-action single-flight and premium purchase idempotency

Messaging premium purchases sent no reference, so the server used a time-based one and a double tap or retry could debit twice. The client now reuses one stable reference per purchase, the server validates it before any spend, and purchases need a Confirm step and cannot be dismissed mid-flight. Pi withdrawal (submit, PIN verify, release), reward claims (wallet and Rewards Centre), payment recovery and Pi payout authorize/revoke gained synchronous ref guards. See `docs/RUN470-MONEY-ACTION-SINGLE-FLIGHT-2026-11-28.md`. No version bump, migration or economics change.

## RUN471 — comma-decimal amount input

Withdraw Pi, Send GHC and Request GHC dropped the comma that many mobile keypads show as the decimal key, so `1,5` became `15`. All three now share `sanitizeAmountInput`. See `docs/RUN471-COMMA-DECIMAL-AMOUNT-INPUT-2026-11-28.md`. No version bump, migration or economics change.

## RUN475 — messaging and verification store writes

The messaging store and verification-request store `rest()` helpers sent every insert, patch and receipt write as a GET, so those writes never reached the database while reporting success. Both now forward method, body and Prefer. Message delete also no longer reports success when nothing changed, and pin/delete store failures return 503. See `docs/RUN475-MESSAGING-STORE-WRITES-2026-11-28.md`. No version bump, migration or economics change.

## RUN474 — comments and saved-posts audit

Saved posts that were deleted, archived, made private or blocked can now be unsaved; mention notices only reach members who can open the post; the mention lookup no longer treats `_` as a wildcard; comment routes validate ids and bodies and cannot raise unhandled rejections. See `docs/RUN474-COMMENTS-AND-SAVES-AUDIT-2026-11-28.md`. No version bump, migration or economics change.

## RUN473 — post and curation audit

Fixes author lookups that targeted a placeholder host (author notifications and curation redistribution never ran), a delete that could report success on rejection, the edit route (media round-trip, rate limit, media-only posts), reward/review-status visibility, curation error mapping and create-route validation. See `docs/RUN473-POST-CURATION-AUDIT-2026-11-28.md`. No version bump, migration or economics change.

## RUN472 — membership attempt reference

The GHC membership purchase now reuses one spend reference per tier and period until the server answers, and an unconfirmed purchase no longer says GHC was not spent. See `docs/RUN472-MEMBERSHIP-ATTEMPT-REFERENCE-2026-11-28.md`. No version bump, migration or economics change.

## Verification and release boundary

The full network/DB-independent static suite passed 63/63 suites. RUN461 focused contract: 21/21. RUN460 referral hardening: 8/8. RUN450 economy journey: 18/18. Phase 11 wallet cross-feature reconciliation: 32/32. Prebuild checks stop because the `typescript` dependency is absent. The complete dependency-backed static suite, Node 24.15+ typecheck/lint/build, browser/device and live Testnet acceptance remain outstanding because the available runtime is Node 22.16.0 and dependencies are absent. No migrations, database writes, provider transactions, Git pushes or deployments were performed. Production remains NOT APPROVED.


## RUN507 — Root bundle metadata reconciliation

Corrected the stale root `LATEST-PROJECT-BUNDLE-README.md` pointer so it identifies the actual 0.338.177 / RUN506 source candidate and accurately states the remaining release gates. Documentation-only; no runtime or financial behavior changed. See `docs/RUN507-ROOT-METADATA-RECONCILIATION-2026-11-28.md`.
