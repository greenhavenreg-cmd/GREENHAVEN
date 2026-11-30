# GreenHaven — Current Project Bundle

**Package:** `gh-connect@0.338.188`  
**Candidate:** RUN535 — Cross-screen Scroll Stability & Navigation Repair  
**Baseline candidate:** RUN534 (`0.338.187`); ultimately derived from the user-designated RUN529 archive (`0.338.182`)  
**Date:** 30 November 2026  
**Status:** Source candidate only; production NOT APPROVED.

RUN535 stabilizes the mobile shell and navigation geometry, removes competing scroll-driven show/hide updates, applies stable small-viewport sizing, and reduces expensive mobile backdrop compositing. No business, financial, authentication, curation, database or migration behaviour changed. See `docs/releases/release-0.338.188-run535.md`.

The records below are historical bundle notes and must not override the current candidate pointer above.

---
**Package:** `gh-connect@0.338.177`  
**Candidate:** RUN524 — Success moments ("The Haven Seal") for confirmed payments, withdrawals, registration and sign-in; RUN523 — Payments scope re-authorized before Pi payments; RUN522 — Premium wallet finish and payout re-consent after upgrades; RUN521 — Pi create rejection reason in diagnostics; RUN520 — Payout failure auto refund and stale reconciliation; RUN519 — Pi create rejection recovery; RUN518 — Server-role read grants; RUN516 — Payout unstarted recovery; RUN515 — Media upload fix; RUN514 — One-line post actions, compact stories, shared Testnet A2U gate (RUN506 detail below)  
**Baseline archive:** `GREENHAVEN-0.338.176-RUN505-CONVERSATION-INBOX-OUTAGE-INTEGRITY-2026-11-28.zip`  
**Working archive:** `GREENHAVEN-0_338_177-RUN512B-PREBUILD-NAV-FIX-2026-11-28.zip`  
**Date:** 28 November 2026  
**Status:** Source candidate only; production NOT APPROVED.

RUN524 adds one shared success moment (gold seal, laurel, count-up amount, haptic and a quiet chime; reduced-motion safe) shown only after the server or Pi has confirmed a withdrawal, membership, listing or community fee, GH Pay purchase, registration or returning sign-in; UI only, no SQL (`docs/RUN524-SUCCESS-MOMENTS-HAVEN-SEAL-2026-11-29.md`).

RUN523 fixes membership, marketplace-listing and curation payments failing with "Cannot create a payment without payments scope": the wallet-consent step leaves the Pi session with wallet_address only, so every Pi payment now re-authorizes the payments scope first; no SQL (`docs/RUN523-PI-PAYMENTS-SCOPE-BEFORE-CREATE-PAYMENT-2026-11-29.md`).

RUN522 adds a premium visual finish to the wallet and withdraw sheet and an operator-set `GH_PAYOUT_CONSENT_EPOCH` that makes every user authorize Pi payouts again once after a system upgrade; no SQL (`docs/RUN522-PREMIUM-WALLET-POLISH-AND-RECONSENT-2026-11-29.md`).

RUN521 surfaces Pi's own short reason (e.g. `HTTP_400_<REASON>`) in the payout diagnostic when payment creation is rejected; diagnostics only, no SQL (`docs/RUN521-PI-CREATE-REJECTION-REASON-2026-11-29.md`).

RUN520 refunds a payout that failed before Pi created a payment immediately, auto-resolves stale payout requests that have no provider payment id, and sweeps matured 48h GHC rewards from the existing daily maintenance route (apply `supabase/migrations/20261129120001_run520_payout_failure_auto_refund.sql`; `docs/RUN520-PAYOUT-FAILURE-AUTO-REFUND-AND-STALE-RECONCILIATION-2026-11-29.md`).

RUN519 makes a definite Pi 4xx rejection at payment creation return the withdrawal to reserved (retryable) instead of locking it as uncertain; no SQL (`docs/RUN519-PI-CREATE-REJECTION-RECOVERY-2026-11-29.md`).

RUN518 records a SELECT-only grant to `service_role` on 27 tables the app reads directly over REST; their absence caused `permission denied` and 503s on Testnet (apply `supabase/migrations/20261129100001_run518_service_role_select_grants.sql`, already applied manually by the operator; `docs/RUN518-SERVICE-ROLE-SELECT-GRANTS-2026-11-29.md`). The missing `gh_discovery_candidates` function is not addressed.

RUN516 lets a payout that failed before reaching Pi return to reserved instead of locking as uncertain (apply `supabase/migrations/20261128120001_run516_pi_earnings_end_execution_unstarted.sql`; `docs/RUN516-PAYOUT-UNSTARTED-RECOVERY-2026-11-28.md`). RUN515 fixes the media-upload "Failed to fetch" failure (data:/blob: fetches were blocked by the CSP `connect-src`; now decoded locally and the CSP corrected; `docs/RUN515-MEDIA-UPLOAD-CSP-FETCH-FAILURE-2026-11-28.md`). RUN514 makes the post vote button tap = like/reactions and hold = Community curation, puts vote, quality, comment, save and share on one line, and shrinks the story rail (`docs/RUN514-ONE-LINE-POST-ACTIONS-AND-COMPACT-STORIES-2026-11-28.md`). RUN513 routes every Testnet A2U, withdrawal, adapter and referral flag through one shared gate that defaults on only in Testnet and names the missing setting; Production/Mainnet stay closed and secrets are never defaulted (`docs/RUN513-TESTNET-A2U-GATE-AND-REFERRAL-DEFAULTS-2026-11-28.md`).

RUN506 resets microphone and camera UI state when a new call session replaces the previous one, exposes toggle state through `aria-pressed`, and announces call phase changes through a polite live region. It preserves server-authorized call signaling, media acquisition, call policy, and hangup behavior. See `docs/RUN506-DIRECT-CALL-CONTROL-STATE-2026-11-28.md`.

RUN512 adds `PI_EARNINGS_ADAPTERS_ENABLED=true` and `GH_WITHDRAWAL_OPERATOR_IDS` to the Testnet activation profile (`config/testnet-payments.env.example`; without the first, referral and other adapter credits are denied) and adds a parity guard between that profile and the flags the code gates on. Configuration and static check only; Production unchanged. See `docs/RUN512-TESTNET-PROFILE-PARITY-2026-11-28.md`. RUN512B also restores the canonical-navigation sentence in `docs/PROJECT_TRUTH.md` that prebuild check 177 (`check-pass40-feed-reconciliation`) requires; that check was failing in the RUN511 bundle and blocked the Vercel build.

RUN511 requires a price greater than zero to publish a product (seller form and listings API; an empty price was previously treated as 0). See `docs/RUN511-MARKETPLACE-POSITIVE-PRICE-2026-11-28.md`.

RUN510 adds an RPC source-drift guard: 20 RPCs called by live routes (incoming calls, discovery, marketplace addresses, group invites, push subscriptions and others) have no migration source in this repository; they are inventoried in `docs/RUN510-RPC-SOURCE-DRIFT-2026-11-28.md` with an operator query to confirm the live catalog. No SQL was applied.

RUN509 replaces every remaining Math.random() ID/token generator with the fail-closed secure-id helpers (CSRF, session salt, Pi OAuth state, call IDs, transfer references, order keys, ledger/payment IDs, content IDs), fixes two notification-bell runtime crashes (a use-before-declaration and an out-of-scope variable) and removes a fabricated random match. See `docs/RUN509-SECURE-RANDOM-SWEEP-AND-NOTIFICATION-BELL-CRASHES-2026-11-28.md`.

RUN507 reconciled this README and registered its record in documentation hygiene (the delivered RUN507 bundle failed `verify:static` on that one check). RUN508 removes `Math.random()` idempotency-key fallbacks from nine money/publish client paths (they now use the fail-closed `secureUUID`) and replaces the comment reaction control that picked a random emoji with a real accessible picker. It also makes the Pi amount parser follow the same comma-decimal rule as the GHC parser (it previously stripped commas, so `1,5` became 15 Pi at the final parse gate). See `docs/RUN508-SECURE-IDEMPOTENCY-AND-COMMENT-REACTIONS-2026-11-28.md`. No server, SQL, ledger, fee or withdrawal logic changed.

RUN505 makes the authenticated conversation inbox fail visibly when required durable membership, conversation, preference, or unread-count reads fail, rather than presenting an outage as an empty or partially populated inbox. RUN504 preserves last-known notification attention during transient store outages and prevents non-durable presence writes from claiming durable success. Earlier RUN470–RUN503 changes remain included; see the individual `docs/RUN*.md` records.

**Verification observed in this workspace:** `npm run verify:static` completed successfully (exit code 0), including the RUN505 inbox outage contract and RUN506 direct-call accessibility contract. This is a source/static verification result only.

**Outstanding release gates:** supported Node.js 24.15.0+, clean dependency installation, TypeScript typecheck, ESLint, Next.js production build, browser/device acceptance, multi-account Testnet verification, and live Supabase outage/recovery checks. The available runtime for this audit was Node.js 22.16.0, below the declared engine requirement; dependencies were not installed. These gates are not represented as passed.

No database migration was applied, no live Supabase data was changed, no Pi/GHC/payment/withdrawal/reward/membership/referral/curation transaction was initiated, and no Git push or Vercel deployment was performed. Production remains NOT APPROVED.
