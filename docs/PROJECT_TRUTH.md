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

Platform checkout static contract: 31 assertions passed. Pi payment scope: 7/7. Success Moments regression: 34/34. Marketplace order transparency: 12/12. Release hygiene: 17/17. Dependency lock integrity, clean migration naming and migration inventory checks passed. Full Node 24.15.0 dependency-backed typecheck/build, Testnet rehearsal and browser/device acceptance remain outstanding.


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

RUN504 focused source contract: **15/15**. The full network/database-independent static suite passes **63/63 suites**. Release hygiene passes **17/17**, project truth **11/11**, documentation hygiene passes, and the migration inventory contains **246/246** synchronized source files.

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
