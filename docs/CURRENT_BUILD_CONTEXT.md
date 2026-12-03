# CURRENT BUILD CONTEXT — 0.338.221 RUN568 (2026-12-03)

**Current source version:** `0.338.221` (RUN568 review candidate; accepted archive remains RUN547). **Current review candidate:** `gh-connect@0.338.221` (RUN568), derived from RUN567 (`0.338.220`). RUN547 (`0.338.200`) remains the user's accepted source archive. Historical migration/programme closeout references RUN447 and RUN443 remain preserved and do not override this baseline. The harmonized programme remains `docs/PHASE-7-8-HARMONIZED-PROGRAM-2026-11-24.md` (RUN385 historical increment).

## RUN568 Web Crypto BufferSource build repair

Current candidate: `gh-connect@0.338.221` (RUN568), derived from RUN567 (`0.338.220`). Fixes the supplied Vercel TypeScript failure in the notification push worker by copying AES-GCM key, IV, authenticated additional data and ciphertext/tag bytes into owned `ArrayBuffer` instances. Crypto format and authentication semantics are unchanged. No remote mutation or deployment. RUN547 remains accepted; production NOT APPROVED.

## RUN567 Notification activation readiness and worker retry safety

Current candidate: `gh-connect@0.338.220` (RUN567), derived from RUN566 (`0.338.219`). The Web Push worker now caps batches at 20, permanently fails deterministic local envelope/subscription faults rather than retrying them, retries only explicit transient provider/network failures and validates a bounded Bearer credential. A read-only audit of the single connected Supabase project found 247 migration records ending at `20261126161651`, no RUN566 social pagination migration, no push schema tables, no deployed Edge Functions and `pg_cron`/`pg_net` not installed (Vault installed). The connected project is not labelled Testnet or Mainnet, so migration and deployment work is blocked pending target confirmation and full reconciliation. Deno and Supabase CLI are unavailable; no lockfile or deployment is claimed. No remote mutation was performed. RUN547 remains accepted; production NOT APPROVED. See `docs/RUN567-NOTIFICATION-ACTIVATION-READINESS-2026-12-03.md`.

## RUN566 Notification history and remote delivery foundations

Current candidate: `gh-connect@0.338.219` (RUN566), derived from RUN565 (`0.338.218`). RUN566 wires cross-source Load older pagination, deterministic social timestamp+ID cursors, durable older-page retention and account-switch invalidation; adds a pinned Web Push sender Edge Function with encrypted subscription decryption, VAPID keypair checks, endpoint allowlisting, durable outbox claim/completion and retry outcomes; adds explicit per-device push opt-in/out and category preferences; reconciles endpoint ownership on account switch; and adds aggregate outbox health metrics, a durable worker heartbeat, an internal scheduler proxy and a separate Vault-backed Supabase Cron proposal. The app requires a recent worker heartbeat before reporting delivery as ready; the sender is disabled by default. The new social cursor migration is source-only and unapplied; the remote-push schema remains a proposal. No scheduler, secrets or deployment were configured. RUN547 remains accepted; production NOT APPROVED.

## RUN565 Notification system second-pass hardening

Current candidate: `gh-connect@0.338.218` (RUN565), derived from RUN564. RUN565 fixes economy mark-all completeness, hardens read-route throttling and request validation, adds bounded economy keyset cursors, makes announcement mark-all page through the full active set up to a fail-closed ceiling, preserves pre-existing push subscriptions on failed registration, corrects delivery capability reporting, adds exact canonical unread counts beyond the visible page cap, and hardens service-worker cache cleanup/click handling. No SQL migration or remote delivery activation. RUN547 remains accepted; production NOT APPROVED. Verification: 90/90 RUN565 controls; static suite 63/63; prebuild dry-run 533 checks; Node 24.15.0 semantic typecheck/lint/build and browser/device acceptance remain outstanding.

## RUN564 Notification centre production hardening

- Independent health state for unified, social, economy and announcement sources; partial source failures are visible and never labelled fully synced.
- Accurate sync status: Checking, Syncing, Synced, Partial sync, Offline saved activity and Sync unavailable.
- Existing notification source retention, account isolation, server read writes, mark-all single-flight and sanitized deep links preserved.
- Verification: 120/120 source controls and 15 source-health runtime invariants; `npm run verify:static` passed; prebuild dry-run discovered 533 checks. Node 24.15.0 full typecheck/lint/build and browser/device acceptance remain outstanding; production NOT APPROVED.

## RUN563 Transaction PIN hardening

- Shared six-digit PIN input with concealed-by-default entry and per-field reveal controls.
- Applied to create, confirm, change, and recovery-reset forms.
- Existing server-side six-digit validation, weak-PIN rejection, durable attempt counting, lockout, hashed storage and bound withdrawal proof remain authoritative.
- Scope remains Pi withdrawals only; other transaction categories are not falsely advertised as protected by this PIN.
- Contract: 100/100 source controls. Node 24.15.0 semantic build and live device/Testnet acceptance remain outstanding.


## RUN562 Onboarding and four-digit device PIN hardening

- New local device PIN setup is exactly four digits, hidden by default and explicitly revealable; setup confirmation, unlock gating and auto-submit single-flight protection are wired.
- Pi continuation remains available when no device PIN is configured. The device PIN remains local UX only; it is not Pi identity, server authentication or financial authorization.
- Onboarding adds accessible step progress, reliable draft persistence for early entry, optional/deselectable goals, up-to-12 optional interests, image type/size admission, durable avatar upload retry and an expanded privacy-aware review summary.
- Verification: 110 focused source controls and 15 device-PIN runtime invariants. Full Node 24.15.0 typecheck/lint/build and physical-device/Testnet acceptance remain outstanding; production NOT APPROVED.

## RUN561 Membership benefit integration

- Centralized tier numeric limits in the shared membership policy catalogue; browser plan definitions and server projections now consume the same values.
- Added authenticated, no-store `GET /api/membership/benefits` backed by the authoritative membership entitlement store.
- Returns effective tier, expiry, entitlement inclusion, release truth, plan-feature limits and VVIP-over-VIP progression.
- Community role authorization and Community ≠ Chat separation remain intact. Unimplemented benefits stay disabled until real feature consumers are shipped.
- Verification: 130/130 focused source controls, 25 policy runtime invariants, full static verification, and a 527-check prebuild dry-run. Node 24.15.0 build/typecheck/lint and live acceptance remain outstanding; production NOT APPROVED.

## RUN560 Membership entitlement hardening and Rewards build regression repair

- **Rewards type repair:** server achievement IDs are matched to `ACHIEVEMENT_CATALOG`; valid rows now include the full canonical `AchievementDefinition` (`icon`, `rarity`, `criterion`) and validated `unlockedAt`. Unknown IDs are ignored instead of receiving invented metadata.
- **Membership privileges:** a server-only feature-level helper checks the durable entitlement against the shared pure `MEMBERSHIP_TIER_ENTITLEMENTS` catalogue; expired/inactive access is denied and store failures return 503. Business-page premium messaging requires the VVIP `creator_business_tools` privilege before any GHC spend. Basic messaging remains free.
- **Benefit rollout truth:** all 25 entitlement keys have release states. Plan, comparison, purchase and success UI disclose availability; not-yet-enabled links are suppressed and purchase requires explicit acknowledgement.
- **Regression matrix:** 120 source controls across twelve areas, including the exact Rewards type failure and Membership privileges; shared catalogue runtime test passes 30 invariants.
- **Verification boundary:** see `docs/RUN560-MEMBERSHIP-ENTITLEMENT-HARDENING-2026-12-02.md`. Full `npm run verify:static` passed and the prebuild dry-run discovered 525 checks. Workspace Node 22.16.0 and absent dependencies prevent a supported Node 24 production build/typecheck/lint claim. RUN547 remains accepted; RUN560 is a review candidate; production remains NOT APPROVED.

## RUN559 Membership production second pass and Vercel build-root repair

- **Membership authority:** optional local cache sync no longer invalidates a successful server status read; stale/unavailable status remains explicit and purchases stay gated without authority.
- **Recovery:** recovery success now requires a non-degraded server status read confirming the recovered paid tier; source-specific Pi/GHC/external messaging is truthful and duplicate payment is discouraged.
- **Lifecycle:** event IDs, dates and source labels are bounded/validated; activity is separately cancellable and has distinct loading, unavailable and empty states.
- **Plan discovery and accessibility:** bounded clearable search, result announcements, resettable empty state, semantic plan tabs/panels, accessible benefit expansion and FAQ disclosure relationships.
- **Vercel build:** package `vercel-build` now runs the same root guard, cache preparation and normal build lifecycle as `vercel.json`; root guard detects missing App/Pages entrypoints and explains Root Directory configuration. The source archive has `app/page.tsx` at repository root; the supplied deployment commit `ac534e6` and Vercel dashboard Root Directory remain unverified.
- **Verification boundary:** see `docs/RUN559-MEMBERSHIP-PRODUCTION-SECOND-PASS-2026-12-02.md`. Workspace Node 22.16.0 cannot substitute for supported Node `^24.15.0`; no remote mutation or deployment is claimed.

## RUN558 Rewards deep hardening and Community build repair

- **Community compile blocker:** moves the viewer identity declaration ahead of the memoized Board filter that consumes it; Community access and membership policy are unchanged.
- **Rewards history:** validates cursor tokens, prevents repeated/non-advancing cursor loops, sanitizes and bounds ledger rows, deduplicates across pages, and preserves account/filter scoping.
- **Achievements:** accepts only durable, valid, unique achievement rows with usable timestamps; shows loading instead of a premature empty state.
- **Rewards navigation:** tabs now expose tab-panel relationships and keyboard navigation moves focus with selection. Empty mission state is explicit.
- **Post reward analytics:** requires durable data for the exact post ID, validates allocation values against the total, and clamps visual approval gauges. Reward amounts remain server-authoritative.
- **Verification boundary:** see `docs/RUN558-REWARDS-DEEP-HARDENING-2026-12-02.md`. Workspace Node 22.16.0 cannot substitute for supported Node `^24.15.0`; no remote mutation or deployment is claimed.

## RUN557 Profile and Community production hardening

- **Deployment blocker repair:** `refreshFeed` exposes a structured cursor `{ before, beforeId }`; profile/feed pagination now validates those fields instead of incorrectly narrowing the object to a string and calling `.trim()` on `never`.
- **Profile Community membership:** bounds and sanitizes conversation-row input and viewer identity, keeps the canonical membership adapter authoritative, and scopes expanded presentation to the active viewer identity.
- **Community Board and discussion:** validates structured pagination cursors, stops non-advancing cursor loops, memoizes filtered/sorted posts, exposes selected filter/sort state accessibly, distinguishes no-match from empty-board states, and preserves discussion drafts until publish confirmation.
- **Members:** directory pagination advances by raw server row count rather than deduplicated visible count; responses remain abortable and fenced by request generation and Community ID; unavailable directory states have retry and are not misreported as empty.
- **Announcements, events and resources:** adds single-flight publishing, bounded fields, HTTPS-only external links, visible errors and draft preservation after failed persistence.
- **Chat:** introduces loading/ready/unavailable access status and a retry path; Chat opening remains fail-closed until separate chat membership is verified. Community membership never auto-enrolls a member in Chat.
- **Verification:** RUN557 focused source contract 61/61; full `npm run verify:static` passed; prebuild dry-run discovered 521 checks; project truth 11/11, release hygiene 17/17, Run #301 20/20; dependency-lock integrity and documentation hygiene passed. TypeScript/TSX syntax transpilation passed for the four edited components. Dependency-backed typecheck/lint/Next production build still require supported Node `^24.15.0`; the current workspace runtime is Node 22.16.0.
- **Release boundary:** RUN547 remains the accepted baseline; RUN557 is review-only. No Supabase, Git, Vercel or secret mutation; production remains NOT APPROVED.

## RUN556 Profile Community and Dashboard hardening

- **Profile Communities:** the membership projection now normalizes conversation rows at a typed boundary, rejects malformed IDs, uses the existing canonical membership adapter, memoizes and deduplicates results, and exposes up to 50 memberships with a compact six-item preview and accessible expand/collapse. Loading, missing identity and confirmed-empty states are distinct. Community membership remains separate from Chat enrollment.
- **Dashboard overlay:** adds a title-labelled modal, initial close-button focus, forward/reverse Tab containment, Escape dismissal, background scroll lock, and focus/scroll restoration.
- **Verification:** RUN556 focused contract 20/20. Full dependency-backed build, typecheck and lint remain unclaimed because the available workspace runtime is Node 22.16.0 while the project requires Node `^24.15.0`.
- **Release boundary:** RUN547 remains the accepted baseline; RUN556 is review-only. No Supabase, Git, Vercel or secret mutation; production remains NOT APPROVED.

## RUN555 profile post-card and editor hardening

- **Post saved-state continuity:** the initial and paginated owner timeline mappers preserve an explicitly supplied `savedByMe`/`saved_by_me` boolean, and the canonical owner post card consumes it. The existing engagement-event reconciliation remains active; missing server state is not fabricated.
- **Edit Profile accessibility:** the editor is a labelled modal dialog with initial focus, Tab/Shift+Tab containment, focus restoration, Escape dismissal only outside an active save, and a disabled close control while saving.
- **Verification:** RUN555 profile card/editor contract 20/20; RUN554 profile readiness 80/80; full `npm run verify:static` passed; Phase 3 Profile 16/16; Phase 4 Identity Snapshot 8/8; Phase 6 Profile Performance 23/23; Phase 7 Premium Profile 9/9; Phase 8 Profile & Matching 14/14; Story/Profile Media UX 13/13.
- **Release boundary:** Node 22.16.0 workspace; supported build requires Node 24.15.0. The prebuild dry-run discovered 519 checks. Full dependency-backed build, lint, typecheck and live Testnet/device acceptance are not claimed. No remote DB, Git or Vercel mutation was performed. RUN547 remains accepted baseline; RUN555 remains review-only.

## RUN553 implementation

- **Composer lifecycle:** closing aborts media work and clears progress; external close requests cannot interrupt active uploads/publishing; text, audience and Community destination controls lock during publish; poll/challenge launch cannot interrupt active composer work.
- **Media admission:** video type, 40 MB size and metadata checks happen before upload-controller allocation; identity/generation are rechecked after metadata inspection; failed attachment entries remain until durable retry succeeds.
- **Draft integrity:** manual and automatic save indicators advance only after the account-scoped draft can be read back; emptying a previously populated draft removes its stale saved copy.
- **Community Board authority:** only confirmed domain members are offered as Board destinations; Community Chat enrollment is not used as membership authority; stale saved destinations remain visible and block publishing rather than silently falling back to Personal Feed.
- **Offline publishing:** canonical post creation fails closed when the connection monitor or browser reports offline; no local-only `create_post` queue is presented as a published post.
- **Polls and challenges:** polls require explicit durable server confirmation before feed distribution; split poll/feed failure is described accurately; challenge creation retains server-first creation and cancellation-on-feed-failure behavior.
- **Verification:** RUN553 55/55; RUN552 27/27; RUN550 18/18; RUN549 12/12; RUN547 52/52; RUN546 40/40; RUN543 26/26; RUN544 37/37; RUN545 37/37; RUN542 14/14; Phase 3 poll accessibility 10/10; creator media 13/13; upload cancellation 12/12; draft recovery 11/11; durable media 7/7; upload recovery 9/9; Community pagination 12/12; Community completion 21/21; project truth 11/11; release hygiene 17/17; dependency lock integrity passed; complete `npm run verify:static` passed 63/63 gates.
- **Prebuild:** dry-run discovered 517 checks. Execution is blocked in this workspace because the installed Node runtime is 22.16.0 and the project requires `^24.15.0`.
- **Runtime:** workspace Node 22.16.0; project requires Node `^24.15.0`. TypeScript/TSX syntax transpilation passed for the three changed components/context files only; dependency-backed typecheck, lint and production build under Node 24 remain outstanding.
- **Release boundary:** no SQL migration, Supabase mutation, Git push, Vercel deployment or secret change. Production remains **NOT APPROVED**.

See `docs/RUN553-COMPOSER-COMMUNITY-SECOND-PASS-2026-12-02.md`, `docs/PROJECT_TRUTH.md` and `docs/SOURCE_OF_TRUTH.md`.
