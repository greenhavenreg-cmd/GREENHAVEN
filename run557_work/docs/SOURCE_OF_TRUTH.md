# GreenHaven source of truth

**Authoritative user-supplied baseline:** RUN547 (`0.338.200`), explicitly accepted by the user.  
**Current review candidate:** RUN558 (`gh-connect@0.338.211`), derived from RUN557 (`0.338.210`).  
**Current source version:** `0.338.211`

RUN547 remains the accepted user-designated source of truth. RUN549, RUN550, RUN551, RUN552, RUN553, RUN554, RUN555, RUN556, RUN557 and RUN558 are generated review candidates and do not replace RUN547 until the user explicitly approves a candidate. RUN550 includes the Pass 40 canonical-navigation documentation repair and the composer/Community hardening described in `docs/RUN550-COMPOSER-COMMUNITY-HARDENING-2026-12-02.md`. RUN551 corrects a stale prebuild assertion for the already-normalized Community poll status; see `docs/RUN551-POLL-STATUS-PREBUILD-REPAIR-2026-12-02.md`. RUN552 hardens post/poll/challenge composition, including truthful offline behavior, bounded photo admission, duplicate poll-option rejection and single-flight submit controls; see `docs/RUN552-COMPOSER-PRODUCTION-READINESS-2026-12-02.md`. RUN553 deepens composer lifecycle, video admission and failed-attachment recovery, confirmed-member Community Board targeting, stale-target handling, offline post fail-closed behavior, and durable poll confirmation; see `docs/RUN553-COMPOSER-COMMUNITY-SECOND-PASS-2026-12-02.md`. RUN554 audits owner profile cards, tabs, timeline, media library, Community memberships, listings, About, professional identity and achievements; see `docs/RUN554-PROFILE-USER-PROFILE-SECOND-PASS-2026-12-02.md`. RUN555 carries the profile post-card saved-state signal through initial and paginated timeline mapping, and upgrades the Edit Profile sheet with modal semantics, keyboard focus containment and focus restoration; see `docs/RUN555-PROFILE-POST-CARD-AND-EDITOR-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.208.md`. RUN556 deepens the Profile → Communities membership list and Dashboard modal lifecycle; see `docs/RUN556-PROFILE-COMMUNITY-DEEP-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.209.md`. RUN557 repairs the structured feed cursor type mismatch exposed by the Vercel build and hardens profile membership, Community Board/discussion pagination and drafts, member-directory pagination, announcement/event/resource publishing, HTTPS links and explicit Chat access verification; see `docs/RUN557-PROFILE-COMMUNITY-PRODUCTION-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.210.md`. RUN558 repairs the RUN557 declaration-order TypeScript failure and hardens Rewards balance/ledger integrity, bounded cursor pagination, achievements hydration, keyboard tab focus, and durable post-reward analytics; see `docs/RUN558-REWARDS-DEEP-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.211.md`.

Preserve the established Next.js, Supabase and Pi architecture and existing authorization, financial, membership, RLS and durable-state boundaries. Community membership and Community Chat participation remain separate. The visible six-item bottom navigation is Home · Discover · Messages · Communities · Cart · Profile; Matches remains a secondary/deep-link tab and Wallet remains an overlay.

External blockers remain: Testnet and Mainnet migration histories must be reconciled against their target databases before promotion; supported Node 24 build, Testnet, two-account and device acceptance are also outstanding. This source-only candidate does not imply a remote push. No production database or provider mutation was performed. No SQL migration was added or applied. No Supabase mutation, Git push, Vercel deployment or secret change occurred. Production remains **NOT APPROVED**.

## Legacy documents

The legacy documents section retains historical release records and verification fixtures for traceability. Their old version pointers do not override the accepted RUN547 baseline or this current candidate record.
The RUN385 harmonized-programme increment remains documented in `docs/PHASE-7-8-HARMONIZED-PROGRAM-2026-11-24.md`; its historical RUN548 follow-on record remains `docs/UPGRADE-WORKLOG-0.338.201.md`. These are historical traceability references, not the current candidate.

## Historical Testnet evidence — RUN333

The following marker is retained solely for legacy verification and does not describe the current source baseline: **RUN333 — Existing Testnet security reconciliation** recorded 46 entries in its historical Testnet snapshot. This historical evidence is not a claim that the present Testnet database has the same state.

## Historical roadmap marker — RUN329

Legacy verification marker only: **RUN329 Phase 4 source closeout and Phase 5 five-run / 50-upgrade programme**. This describes an earlier roadmap checkpoint and is not the current RUN550 scope or source version.

Release execution requires explicit operator approval. This source-only candidate does not push to GitHub, deploy to Vercel, apply migrations or mutate live provider/database state.

RUN556 adds the Profile → Communities membership-list deepening and Dashboard modal keyboard/focus lifecycle hardening; see `docs/RUN556-PROFILE-COMMUNITY-DEEP-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.209.md`. RUN557 repairs the feed cursor contract and adds the profile/Community safeguards documented in its report. RUN547 remains the accepted baseline.
