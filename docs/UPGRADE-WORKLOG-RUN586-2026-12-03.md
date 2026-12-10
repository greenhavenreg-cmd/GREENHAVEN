# RUN586 upgrade worklog — 2026-12-03

## Parent and authority

- Parent candidate: RUN585 (`0.338.224`).
- Accepted baseline: RUN547 (`0.338.200`).
- Candidate version remains `0.338.224`.

## Phase 1 closeout engineering

- Added `lib/server/economy/store-event-bridge.ts` and rewired economy notifications/store registration to eliminate the runtime import cycle while retaining the optional memory event mirror.
- Added `lib/domains/service-registry.ts`; domain factory now reads the low-level registry instead of importing the compatibility adapter.
- Updated RUN585 audit generation to distinguish runtime import cycles from type-coupled source components.
- Current complete graph: 2,055 source files, 3,974 local edges, zero unresolved imports, zero executable runtime cycles, one type-coupled component.

## Phase 2 first implementation

- Mounted Home tab continues to use the canonical `EnhancedFeedScreen`.
- Added opt-in foundation scope to the live Home/Feed screen.
- Migrated topic exploration, creator discovery and community discovery panels to `FoundationCard` and `FoundationSectionHeading`.
- Preserved existing feed ranking, preference, visibility, identity, composer, story, pagination and post-interaction ownership.
- No API or database schema changes.

## Added artifacts

- `scripts/check-run586-phase2-home-feed-foundation.mjs`
- `scripts/test-run586-architecture-bridges.mjs`
- `docs/phase2/RUN586-PHASE1-CLOSEOUT-PHASE2-HOME-FEED-START.md`
- `docs/phase2/RUN586-HOME-FEED-RECONSTRUCTION-PLAN.md`

## Verification and limitations

- RUN585 architecture gate: 17/17.
- RUN586 Home/Feed foundation gate: 16/16.
- RUN586 architecture bridge runtime tests: 2/2.
- Full `npm run verify:static`: PASS (exit code 0).
- Package JSON parse and JavaScript syntax checks: recorded in final validation.
- Node 24.15.0 build/typecheck/lint and browser/device acceptance remain open; environment has no installed dependencies and currently provides Node 22.
- No GitHub push, Vercel deployment, remote database/provider mutation, secret rotation or scheduler activation.

## Review status

RUN586 is a review candidate only. RUN547 remains accepted.
