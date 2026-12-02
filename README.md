# GreenHaven GH-CONNECT — RUN559 Membership Production Second Pass

**Package:** `gh-connect@0.338.212`  
**Current source version:** `0.338.212`  
**Review candidate:** RUN559, derived from RUN558 (`0.338.211`)  
**Accepted source of truth:** RUN547 (`0.338.200`) until explicit user approval of a newer candidate.  
production status: **NOT APPROVED**.

RUN559 hardens Membership status authority, lifecycle activity, purchase recovery confirmation, plan search and empty states, comparison accessibility, benefit disclosure and FAQ semantics. It aligns the package-level Vercel build entrypoint with the repository's preparation/build flow and adds a Next.js project-root guard with an actionable Root Directory diagnostic. RUN558 Rewards hardening and RUN557 Profile/Community hardening remain included.

## Verification

- RUN559 Membership/build contract: **80/80** across eight areas with ten controls each.
- Full `npm run verify:static`: **passed**.
- RUN558 Rewards: **72/72**; RUN557 Profile/Community: **61/61**; RUN556 Profile Community/Dashboard: **20/20**.
- Phase 9 Membership experience: **23/23**; Membership foundation: **18/18**; Membership consumer audit: **8/8**; Priority 4 Membership transformation: **31/31**; RUN472 purchase-attempt reference: passed.
- Run #300 release integrity: **22/22**; Run #301 release-gate hardening: **20/20**; project truth: **11/11**; release hygiene: **17/17**; dependency-lock integrity and documentation hygiene passed.
- Vercel root guard passed against the included root `app/page.tsx`; prebuild dry-run discovered **523** checks.
- Membership TSX syntax transpilation reported zero syntax diagnostics.

## Vercel build failure interpretation

The supplied log's deployed `vercel-build` script runs plain `next build`, then Next.js reports that it cannot find `app` or `pages`. This source archive contains `app/page.tsx` at the repository root. RUN559 changes `vercel-build` to validate the project root, clean stale Webpack cache, and invoke `npm run build` (which runs the normal prebuild lifecycle). If Vercel's configured Root Directory is a subfolder, set it to the repository root (`.`). The supplied deployment commit `ac534e6` has not been independently reconciled against this archive, so confirm that the deployment uses the intended source revision.

## Verification limits and release boundary

The workspace uses Node 22.16.0; this project requires Node.js `24.15.0` (`^24.15.0`). Full prebuild execution, dependency-backed typecheck/lint, the Next.js production build, live Pi Testnet, two-account and device acceptance remain outstanding. The prebuild dry-run is not a full prebuild. No SQL migration was added or applied; no Git push, Vercel deployment, Supabase mutation or secret change was performed. RUN547 remains the accepted baseline; RUN559 is review-only and production remains **NOT APPROVED**.

See `docs/RUN559-MEMBERSHIP-PRODUCTION-SECOND-PASS-2026-12-02.md`, `docs/UPGRADE-WORKLOG-0.338.212.md`, `docs/PROJECT_TRUTH.md` and `docs/SOURCE_OF_TRUTH.md`.
