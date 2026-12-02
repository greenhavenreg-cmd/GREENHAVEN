# GreenHaven GH-CONNECT — RUN558 Rewards Deep Hardening

**Package:** `gh-connect@0.338.211`  
**Current source version:** `0.338.211`  
**Review candidate:** RUN558, derived from RUN557 (`0.338.210`)  
**Accepted source of truth:** RUN547 (`0.338.200`) until explicit user approval of a newer candidate.  
Production status: **NOT APPROVED**.

RUN558 fixes the Community viewer declaration-order TypeScript error exposed by the supplied Vercel build and hardens Rewards balance authority, history pagination and ledger row validation, durable achievement hydration, keyboard tab focus, and post-reward analytics integrity. RUN557 repaired the structured feed cursor mismatch and hardened profile Community membership projection, Board/discussion pagination and draft preservation, verified member-directory pagination, announcements/events/resources publishing, HTTPS-only links, and explicit Community Chat access checks. RUN554 audits profile cards and owner-profile sections, including account-safe listings, accurate Community membership and achievements states, robust timeline/content pagination, and complete media presentation, with identity and professional achievements grouped in the private Dashboard. RUN553 deepens the post composer, media recovery, Community Board targeting, poll creation and challenge publishing. It closes the invalid-video upload-slot leak; clears stale upload progress on close; retains failed attachments until durable retry succeeds; verifies draft writes before showing saved status; requires confirmed Community membership for Board targets; preserves stale draft targets as unavailable instead of silently redirecting them; and disables post creation through a local-only offline queue when no durable server-backed outbox exists. Poll creation now requires the server's explicit durable confirmation before feed distribution.

Focused RUN553 composer/Community contract: **55/55**. Retained focused contracts: RUN552 27/27; RUN550 18/18; RUN549 12/12; RUN547 52/52; RUN546 40/40; RUN543 26/26; RUN544 37/37; RUN545 37/37. The complete static verification suite passed **63/63 gates**; focused source contracts are listed above. These are source/static checks, not browser/device end-to-end tests.

The workspace uses Node 22.16.0 while this project requires Node `^24.15.0`; the prebuild dry-run discovers 517 checks, but full prebuild execution, dependency-backed typecheck/lint, Next.js production build, live Testnet and two-account/device acceptance remain outstanding.

No SQL migration, Supabase mutation, Git push, Vercel deployment or secret change was performed. Production remains **NOT APPROVED**.

See `docs/RUN553-COMPOSER-COMMUNITY-SECOND-PASS-2026-12-02.md`, `docs/PROJECT_TRUTH.md` and `docs/SOURCE_OF_TRUTH.md`.
