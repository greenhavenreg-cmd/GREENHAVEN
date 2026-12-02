# CURRENT BUILD CONTEXT — 0.338.203 RUN550 (2026-12-02)

**Current source version:** `0.338.203` (review candidate; accepted archive remains RUN547). **Current review candidate:** `gh-connect@0.338.203`. RUN547 (`0.338.200`) remains the user's accepted source archive; RUN549 (`0.338.202`) is the parent candidate. Historical migration/programme closeout references RUN447 and RUN443 remain preserved and do not override this baseline. The harmonized programme remains `docs/PHASE-7-8-HARMONIZED-PROGRAM-2026-11-24.md` (RUN385 historical increment).

## RUN550 implementation
- **Pass 40 deployment blocker:** documented the canonical six-item navigation contract already present in `lib/navigation/destinations.ts`; did not change navigation behavior or weaken the assertion.
- **Composer:** removed duplicate focus-trap and body-scroll-lock lifecycles in favor of `useDialogA11y`; normalized and deduplicated Community target IDs; added a stale target publish guard; disabled media actions while busy/already occupied; bounded pasted image additions; improved accessible names and character-count announcement.
- **Community feature surfaces:** poll options are deduplicated and bounded; unknown poll states fail closed; event RSVP state follows server-provided props and reports failures; resource remove controls use 44px hit areas and contextual labels; malformed guideline category/priority values receive safe fallbacks.
- **Verification:** Pass 40 12/12; RUN550 composer/Community 18/18; RUN549 12/12; RUN548 8/8; RUN547 52/52; RUN542 14/14; RUN543 26/26; RUN544 37/37; project truth 11/11; release hygiene 17/17; dependency-lock integrity passed. Prebuild dry-run discovers 515 checks; the full suite has not been executed end-to-end.
- **Runtime:** workspace Node 22.16.0; project requires Node `^24.15.0`. Dependency-backed typecheck, lint and production build under Node 24 remain outstanding. The two changed TSX files passed TypeScript syntax transpilation only.
- **Release boundary:** no SQL migration, Supabase mutation, Git push, Vercel deployment or secret change. Production remains **NOT APPROVED**.

See `docs/RUN550-COMPOSER-COMMUNITY-HARDENING-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.203.md`.
