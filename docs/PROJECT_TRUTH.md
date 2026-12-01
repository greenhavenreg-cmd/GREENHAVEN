> Latest generated review candidate: `gh-connect@0.338.196` / RUN543 (1 December 2026), derived from RUN542 (`0.338.195`). It refines the Communities directory/detail experience and long-list rendering. It is not deployed and does not replace the user-designated RUN529 source of truth unless accepted.

# Current project truth — 0.338.196 RUN543 (2026-12-01)

**Current package candidate:** `gh-connect@0.338.196`  
**Current source version:** `0.338.196`

## RUN543 — Community production readiness

RUN543 adds server-authoritative active-versus-pending join handling; removes automatic Chat membership on Community join; excludes ordinary named group chats from the Community directory; adds an authenticated outgoing-request inbox and atomic cancellation RPC; adds manager-only event and resource publishing workflows; and supports server-confirmed RSVP cancellation. RUN542 compact directory navigation and rendering improvements remain included.

**Calling boundary:** RUN541 provides 1:1 calls only. Community-wide group calls remain unimplemented pending a dedicated SFU-backed group session and participant authorization architecture. No fake group-call controls are exposed.

**Verification:** RUN543 focused source contract 26/26. Full static suite, dependency-backed build and Android/Pi Browser acceptance remain outstanding. See `docs/UPGRADE-WORKLOG-0.338.196.md`.

---

> Latest generated review candidate: `gh-connect@0.338.194` / RUN541 (1 December 2026), derived from the available RUN540 archive. This candidate strengthens direct voice/video calling, call authorization, ICE/media recovery and call controls. It is not deployed and does not replace the user-designated RUN529 source of truth unless accepted.

# Current project truth — 0.338.194 RUN541 (2026-12-01)

**Current package candidate:** `gh-connect@0.338.194`  
**Current source version:** `0.338.194`

## RUN541 — Direct voice/video calling foundation

RUN541 builds on the existing direct-call architecture. It adds server-side connection eligibility checks, correct ringing/accepted UI phases, ICE candidate buffering, recovery of incoming-call polling after terminal calls, improved microphone/camera permission failure handling, camera switching, connected-call duration, authenticated server-synced call history with device-local fallback, compact call header controls, and stricter TURN URI/shared-secret validation.

**Live media remains operator-gated.** `GH_CALLS_ENABLED` must remain false until a real Coturn-compatible TURN relay is provisioned and the server-only `GH_CALL_TURN_URLS` and `GH_CALL_TURN_SHARED_SECRET` values are configured. No relay, Vercel secret, Supabase migration, or deployment was provisioned by this candidate. Foreground incoming-call polling is implemented; background/closed-app push ringing is not.

**Verification:** RUN541 focused source contract 18/18. Full static verification, dependency-backed build, two-device WebRTC/TURN tests and Android/Pi Browser acceptance remain outstanding. See `docs/UPGRADE-WORKLOG-0.338.194.md`.

---

# Current project truth — 0.338.193 RUN540 (2026-12-01)

**Current package candidate:** `gh-connect@0.338.193`.
**Current source version:** `0.338.193`.
**Parent baseline:** RUN535 / `0.338.188`, derived from the user-designated RUN529 archive.
**Current status:** **NOT APPROVED** (source candidate only).

## RUN539 — Native device keyboard for device PIN entry

- Removed the custom numeric keypad from the device-lock/setup screen.
- Replaced the screen-reader-only PIN field with a visible masked input configured with `inputMode="numeric"`, digit-only input normalization, bounded length and autocomplete disabled.
- Setup, confirmation and unlock now use the operating system keyboard; the on-screen submit action and hardware Enter key remain available.
- The lock surface can scroll when the mobile keyboard reduces the visible viewport.
- Existing `configurePin`, `unlockWithPin`, Pi re-authentication fallback and session-lock state transitions remain unchanged.
- No withdrawal PIN, wallet, GHC, database, migration or server authorization logic changed.

**Verification:** RUN539 focused source contract 11/11. RUN539 full static verification was not completed; the release metadata synchronization was still pending at that point. Dependency-backed TypeScript/Next.js build and physical Android/Pi Browser keyboard acceptance remain outstanding.

No Git push, Vercel deployment, Supabase mutation or migration application was performed. Production remains **NOT APPROVED**.

---



## RUN540 — Messages header refinement (1 December 2026)

- Slimmed the fixed Messages header and removed the permanently expanded relationship action card from the header area.
- Kept search immediately available and replaced the large filter workspace with a compact, horizontally scrollable row of icon-led filter chips.
- Preserved all six inbox filters, unread/request/archive counts, accessible text labels, tab semantics, keyboard navigation and active-filter clearing.
- Moved relationship guidance into the scrollable inbox as a compact row so it no longer competes with the search and filter controls for fixed screen space.
- No messaging data, authorization, delivery, conversation state, server API, database or migration behavior changed.

**Verification:** RUN540 focused source contract 11/11. Full static suite and dependency-backed Next.js build are pending. Physical Android/Pi Browser visual acceptance remains outstanding.

## RUN536 — Vercel curation contribution TypeScript repair

- Vercel's supplied deployment log confirms all 502/502 prebuild checks passed and Next.js 15.5.26 compiled successfully before TypeScript failed at `components/ghc/post-action-bar.tsx:138` with `TS2304: Cannot find name 'up'`.
- The `up` identifier was local to `voteBtn()` and unavailable in the sibling `vote()` handler. The handler now uses `c === "upvote"`, deriving direction from its own argument.
- The existing `contributeGhc` explicit-consent boolean remains required; downvotes cannot request a GHC contribution, and no client balance or amount authority was introduced.
- Removed five unused `@next/next/no-img-element` eslint suppressions reported by Vercel. They were warnings, not the build blocker.
- No financial policy, API, wallet, ledger, authentication, database or migration behavior changed.

## RUN536 verification

RUN534 curation consent/dismissal contract: 13/13. Prebuild check manifest: 502/502 discovered in dry-run. The complete dependency-backed TypeScript/Next.js build has not been run in this workspace because `node_modules` is absent. The user's Vercel log establishes that the previous candidate's prebuild and compile passed and identifies the repaired TS2304 error. Full Vercel deployment remains unverified.

No Git push, Vercel deployment, Supabase mutation or migration application was performed. Production remains **NOT APPROVED**.

---

# Previous project truth — 0.338.188 RUN535 (2026-11-30)

**Current package candidate at RUN535:** `gh-connect@0.338.188`.
**Current source version at RUN535:** `0.338.188`.
**Parent baseline:** RUN534 (`0.338.187`), ultimately derived from user-designated RUN529 (`0.338.182`).
**Current status:** **NOT APPROVED** (source candidate only).

## RUN535 — Cross-screen scroll and navigation stability

- The previous app shell auto-hid the bottom navigation by setting its height, flex-basis and max-height to zero while the main content was scrolling. The main content then changed height, altering scroll geometry during momentum scrolling.
- A `pointerdown` on the main content immediately revealed the navigation again; the scroll handler could hide it on the next frame. This created a direct touch-scroll show/hide/resize feedback loop. Nested scroll handlers and a shared custom event added competing visibility signals.
- RUN535 removes scroll- and typing-driven bottom-navigation visibility changes and keeps the navigation's flex footprint invariant. The nav is no longer collapsed or reinserted during scroll.
- The primary mobile app shell uses the stable small viewport (`100svh`) instead of dynamic viewport height, preventing Android browser toolbar expansion/collapse from resizing the shell while a user scrolls.
- The shared collapsing-header hook uses a 20px enter/exit hysteresis band, coalesces scroll work to one animation frame, avoids per-frame scroll-position React state updates, and cancels a pending frame on unmount.
- Mobile app chrome uses opaque surfaces rather than repeatedly compositing large live backdrop blurs.
- No business, wallet, payment, authentication, curation, ledger, database, migration, or server-authority logic changed.

## RUN535 verification

The RUN535 scroll-stability contract passes 11/11. Full `npm run verify:static` passed across the complete repository regression suite. Node.js 22.16.0 is available in this workspace; the project requires Node.js 24.15.0 and dependencies are not installed, so full typecheck/lint/production build and Android/Pi Browser device acceptance remain outstanding.

## RUN534 — Curation reward consent and interaction reliability

- Live Testnet read-only inspection confirms the curation write RPC, `ghc_curation_reward_credit`, and `ghc_curation_redistribute` exist. The live direct-credit function returns `GHC_ISSUANCE_POLICY_LOCKED`; the database Daily-Claim-only issuance guard is intentional and remains unchanged.
- Live aggregate counts at audit time: 2 curation votes, 2 curation activity events, 0 curation reward claims, 0 curation reward ledger rows, and 0 curation redistribution ledger rows. This confirms that voting has been recorded but no GHC was earned or transferred through curation in the inspected Testnet state.
- Balance-funded redistribution is a transfer of existing GHC from voter to post author, not issuance. RUN534 changes the API to require explicit per-vote `contributeGhc: true` consent before this transfer path can run. The client defaults consent to false; the UI discloses the percentage-scaled amount and that it will be deducted from available balance. No client-supplied amount or balance is trusted.
- Direct vote-based GHC issuance remains disabled. No Daily Claim policy, ledger trigger, reward formula, redistribution SQL function, eligibility rule, or feature flag was enabled or weakened.
- Curation tray now closes on outside tap, Escape, and when the user switches to like/comment/save/share. The entrance is fade-only; no book-like translate/scale motion remains.
- API responses distinguish the Daily-Claim-only direct-issuance policy, server redistribution feature flag, consent state, and whether a funded contribution was actually attempted/recorded.
- No SQL migration or database mutation was introduced. Supabase inspection was read-only.

## RUN534 verification

RUN534 curation consent/dismissal contract: 12/12; RUN473 curation audit contract: passed; post-curation dashboard: 12/12; post-curation production phases: 12/12; Phase 27 curation/scroll contract: 12/12. Full `npm run verify:static` is recorded separately below after release metadata synchronization. Node.js 22.16.0 is present; the project requires Node.js 24.15.0 for full TypeScript/lint/Next.js production build acceptance.

No Git push, Vercel deployment, environment-variable change, SQL migration, GHC credit, debit, or redistribution was performed. Production remains **NOT APPROVED**.

---

# Current project truth — 0.338.186 RUN533 (2026-11-29)

**Current package candidate:** `gh-connect@0.338.186`.
**Current source version:** `0.338.186`.
**Parent baseline:** RUN532 (`0.338.185`), derived from the user-designated RUN529 project archive.
**Current status:** **NOT APPROVED** (source candidate only).

## RUN533 — Registration completion and daily welcome sequencing

- Fixed a registration completion dead-end: after `/api/auth/onboarding-complete` durably confirms `onboardingCompleted: true`, an unbound/in-memory domain service can no longer veto the successful server result. The domain event is best-effort only after server confirmation.
- The onboarding completion request now has a 15-second abort timeout, so poor network conditions resolve to a retryable failure instead of leaving the final action indefinitely pending.
- A server-confirmed completion updates the Pi auth lifecycle to `READY / complete` in the current session. The app no longer remains on the final profile-review step after the identity row is completed.
- The unauthenticated welcome screen now uses the official horizontal GreenHaven lockup at a restrained size, one concise welcome line and a compact on-screen fingerprint-style sign-in control; the existing Pi SDK/OAuth handlers remain unchanged.
- The daily welcome moment is visually modal-priority. The daily GHC claim FAB/hint/sheet is suppressed while the welcome is open and becomes available after the user dismisses the welcome and reaches Home.
- Existing authentication verification, identity ownership, profile validation, reward claim authority and ledger paths are unchanged.
- No SQL migration or financial mutation was introduced.

## RUN533 verification

Focused registration/welcome recovery contract: 12/12. Prior wallet/welcome, neutral sign-in, wallet/re-consent and Success Moments contracts are retained. Full dependency-backed TypeScript/lint/Next.js build and device/Testnet acceptance remain operator gates.

No Git push, Vercel deployment, Supabase mutation, migration application or production approval was performed.

---

# Current project truth — 0.338.185 RUN532 (2026-11-29)

**Current package candidate:** `gh-connect@0.338.185`.
**Current source version:** `0.338.185`.
**Parent baseline:** user-designated RUN529 archive (`0.338.182`).
**Current status:** **NOT APPROVED** (source candidate only).

## RUN532 — Wallet and Welcome Experience Refinement

- Wallet hierarchy is balance-first; the available-balance hero is the primary focal point.
- Send, request, receive, withdraw and history actions retain their existing handlers and authorization paths.
- A concise recent-activity preview is attached to the balance surface; GHC ledger rows and Pi payment/withdrawal rows remain separated.
- Full searchable/filterable history and transaction detail flows remain available through the existing history navigation.
- Secondary insights and registration-bonus information are moved away from the primary balance hierarchy.
- Sign-in UI copy is provider-neutral. Existing Pi SDK/OAuth authentication, server-side verification and session creation are unchanged; no provider label or technical warning is exposed in the welcome sign-in presentation.
- A daily welcome moment is shown after authenticated Home is reached, once per local calendar day per account, using the official GreenHaven logo unchanged.
- No SQL migration, wallet ledger, withdrawal, payment, payout or authentication function changed.

## RUN532 verification

Focused wallet/welcome presentation contract: 12/12. Neutral sign-in UX: 3/3. RUN522 wallet/re-consent: 10/10. RUN524 Success Moments: 34/34. Full `npm run verify:static` passes (63/63 suites), including the reconciled RUN301 release metadata and the updated wallet/sign-in regression contracts. Node 24.15.0 dependency-backed typecheck/build, device/browser acceptance and live Testnet verification remain outstanding.

---

# Current project truth — 0.338.182 RUN529 (2026-11-29)

**Current package candidate:** `gh-connect@0.338.182`.
**Current source version:** `0.338.182`.
**Parent baseline:** user-designated RUN524 archive; RUN526 was the preceding generated implementation slice.
**Current status:** **NOT APPROVED** (source candidate only).

## RUN529 — Platform-wide checkout hardening

- Shared internal-balance checkout orchestration now covers Marketplace GHC and Messaging Premium GHC purchase paths.
- PI earnings remain a distinct internal ledger; GHC remains a separate utility ledger; direct Pi Network wallet payments continue through the provider-intent verification path. No cross-asset conversion or shared balance is introduced.
- Product amount, buyer identity and ledger reference are server-derived. Messaging Premium continues to use its server catalog price and stable client retry reference.
- PI earnings spend SQL remains `REVIEW_REQUIRED / HOLD_VALIDATION`; it must be rehearsed against exact Testnet schema and payout lock-order invariants before application.
- No database migration was applied, no Mainnet/provider flag was enabled, and no production deployment was performed.

## RUN529 verification

Platform checkout static contract: 31 assertions passed. Pi payment scope: 7/7. Success Moments regression: 34/34. Marketplace order transparency: 12/12. Release hygiene: 18/18. Dependency lock integrity, clean migration naming and migration inventory checks passed. Full Node 24.15.0 dependency-backed typecheck/build, Testnet rehearsal and browser/device acceptance remain outstanding.


## Canonical navigation

Primary bottom navigation, in order: Home · Discover · Messages · Communities · Cart · Profile. The order is defined by `BOTTOM_NAV_IDS` in `lib/navigation/destinations.ts` and is asserted by `scripts/check-pass40-feed-reconciliation.mjs`.

## RUN504 — Notification outage and messaging presence durability

- Unified notification count and list reads return HTTP 503 when their durable store reports failure. They no longer present store failure as a successful empty list or zero unread count.
- Social notification count and list reads likewise return HTTP 503 on failed, missing or malformed store results.
- Social notification responses use `Cache-Control: no-store, private`.
- The notification bell retains last-confirmed durable rows for failed stores, includes retained unread rows in its count, and clears retained data on account switch.
- The app shell retains the last confirmed social/economy attention counts during transient server failures; authentication denial still clears attention.
- Messaging presence reports `durable: true` only when the Supabase write succeeds. Non-production memory fallback may still return a usable local response, but it is explicitly `durable: false`. Production continues to fail closed if durable presence storage is unavailable.

## Preserved RUN503 integration

Discover → Events opens the authenticated Events directory backed by `/api/ecosystem/events`. Discover → Services opens the durable Marketplace-backed directory. Selecting a service hands off its exact listing ID to Marketplace. RSVP offers Going, Maybe and Can't go through the existing authenticated community platform route and `gh_community_event_rsvp` RPC. The UI changes state only after explicit successful durable confirmation.

## Preserved authority boundaries

- No database migration or schema change was introduced.
- No GHC ledger, Pi payment, withdrawal, membership, referral, rewards or curation economics were changed.
- RSVP actor identity and messaging identity remain server-session-derived.
- Pi Mainnet/Testnet separation and server-only provider credentials remain unchanged.
- Votes do not mint GHC; no client-side minting or settlement authority was introduced.
- Marketplace seller, stock, order and checkout authority remains server-side.

## Verification status

RUN504 focused source contract: **15/15**. The full network/database-independent static suite passes **63/63 suites**. Release hygiene passes **18/18**, project truth **11/11**, documentation hygiene passes, and the migration inventory contains **246/246** synchronized source files.

The repository requires Node.js `^24.15.0`; the available runtime is Node.js 22.16.0. Dependencies are not installed. A supported-runtime clean install, TypeScript, lint, and Next.js production build, browser/mobile acceptance and live Testnet verification have not been certified here. The source migration inventory is not evidence of applied migrations and does not establish that any migration is applied to Testnet or Mainnet.

## Operator gates still required

- Node 24.15.x clean install and full prebuild/typecheck/lint/production build.
- Browser and mobile acceptance, including two-account messaging, privacy, notifications and RSVP tests.
- Testnet payment, wallet, withdrawal, rewards, membership and provider reconciliation.
- Independent Testnet and Mainnet migration-history reconciliation.
- Live Pi provider verification and deployment-environment review.

No Git push, Vercel deployment, Supabase mutation, migration application, provider transaction or Mainnet action was performed. Production remains **NOT APPROVED**.


RUN505: authenticated conversation inbox reads now fail explicitly when required durable membership, conversation, preference or unread-count reads fail; production without durable messaging storage fails closed. No financial authority or migration behavior changed.

## RUN505 — Conversation inbox outage integrity

Required durable reads for inbox membership, conversations, member preferences and unread counts now fail explicitly on error. Production without the durable messaging store fails closed. See `docs/RUN505-CONVERSATION-INBOX-OUTAGE-INTEGRITY-2026-11-28.md`.


## RUN506 — Direct-call control state and accessibility

Direct-call microphone/camera state is reset when a new call ID becomes active. Toggle state is exposed via `aria-pressed`, and call-phase changes use a polite live region. No signaling, authorization, financial authority or migration behavior changed. This is a client-side UX/accessibility improvement only; live call transport and production acceptance remain operator gates.
