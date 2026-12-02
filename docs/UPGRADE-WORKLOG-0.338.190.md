# RUN537 upgrade worklog — 0.338.190

Date: 30 November 2026

## Scope

Cross-screen navigation and scrolling refinement based on the supplied 65-second Android recording.

## Changes

- Reduced bottom navigation height to 4.05rem, removed heavy shadow/backdrop treatment, and compacted icon/label spacing.
- Removed the Community tab's outer `gh-scroll-root` wrapper. The Community directory now has one vertical scroll owner: its inner native momentum scroll region. The module shell itself is clipped and non-scrollable, preventing nested vertical scroll containers from competing.
- Kept Community scroll handling native (`pan-y`, touch momentum, no scripted smooth scrolling) and disabled scroll anchoring on the changing directory list to prevent content insertions from pulling the viewport unexpectedly.
- Slimmed shared app header surfaces and removed shadow/backdrop layers from compact chrome.
- Added deliberate press-and-hold immersive reading: a 520ms hold on non-interactive content hides top and bottom chrome; tapping content restores it. Buttons, links and form controls are excluded from the gesture.
- Added RUN537 regression contract and registered it in static and Vercel prebuild checks.

## Preserved

No auth, wallet, GHC ledger, payout, curation, messaging API, database schema or migration behavior was changed. No remote deployment or Git push was performed.

## Verification

- RUN537 focused contract: 9/9 passed.
- RUN535 scroll-stability regression: 11/11 passed.
- Prebuild manifest dry-run: 503 checks discovered.
- Full static verification was attempted and exposed a stale RUN453 expectation after the shell class became a template literal; the test was updated. A subsequent full run progressed further but stopped on a separate stale release metadata check, which was corrected in source. The complete suite must be rerun before claiming a full pass.
- Full Next.js build and physical Android/Pi Browser acceptance remain outstanding.

Node.js 24.15.0 is the required supported build runtime.

RUN537 is a generated review candidate derived from RUN536, not a replacement for the user-designated source of truth unless explicitly accepted.

## Coordinated implementation steps

1. Inspected the supplied Android recording at sixteen points across its full duration.
2. Compared the Community tab's outer app wrapper with its inner directory scroller.
3. Removed the competing outer vertical scroll root from the Community tab.
4. Kept the inner directory as the single native momentum scroll owner.
5. Disabled scroll anchoring for the changing community directory list.
6. Reduced the bottom navigation's height and touch-control visual padding.
7. Removed the heavy shadow and backdrop layer from the bottom navigation.
8. Slimmed the shared expanded and compact header surfaces.
9. Added a deliberate long-press immersive-reading mode with interactive-control exclusions and tap-to-restore behavior.
10. Added the RUN537 regression contract and registered it in static and prebuild pipelines.
11. Updated package, lockfile, release identity, README, project truth, source-of-truth and verified manifest to `0.338.190`.
12. Preserved financial, identity, API, database and migration authorities without modification.

## Source-only verification limits

This is a source-only verification scope. No dependency-backed Next.js production build or physical Android/Pi Browser acceptance run has been performed in this workspace. The project requires Node.js 24.15.0 for its supported build runtime. No GitHub push, Vercel deployment, Supabase mutation or migration application was performed.
