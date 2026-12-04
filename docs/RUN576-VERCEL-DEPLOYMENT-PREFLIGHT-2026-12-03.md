# RUN576 — Vercel deployment and onboarding release-gate repair

**Parent candidate:** RUN575 (`0.338.224`)  
**Status:** source-level deployment repair candidate; production is not approved.

## Reported failure

The supplied deployment log stopped during prebuild at `scripts/check-run562-onboarding-production.mjs`, reporting `109/110` controls and exiting before `npm run build`. `BUILD_UTILS_SPAWN_1` is the outer build runner reporting that non-zero exit; it is not, by itself, a separate Next.js compiler diagnostic.

## Findings against the uploaded RUN575 source

- The exact RUN562 checker in this archive passes **110/110**, including all ten `ReleaseAndAccessibility` controls.
- Package version, `package-lock.json` top-level version, `packages[""].version`, and `APP_RELEASE_VERSION` are synchronized at `0.338.224`.
- RUN562's device-PIN runtime test passes **15 invariants**.
- Vercel's project-root guard and safe Webpack-cache preparation pass.
- The source requires Node `^24.15.0`, pins `.nvmrc` to `24.15.0`, and CI asserts exact Node `24.15.0`.
- The prebuild manifest contains 545 checks in this candidate. Its dry-run succeeds.
- The available local runtime is Node `22.16.0`; the supported-runtime gate correctly refuses a full prebuild/build under that runtime. `node_modules` is not included in the archive.

The `109/110` deployment result therefore does not reproduce from the supplied RUN575 archive. The likely explanation is that Vercel built a different commit/artifact or had mismatched package/lock/release metadata at deployment time. This must be confirmed by comparing the failed deployment's commit SHA and uploaded source with this archive; it cannot be proven from the supplied excerpt alone.

## Changes

1. Added `scripts/check-run576-deployment-preflight.mjs` to validate package/lock/app-release consistency, supported Node pinning, Vercel root/cache/build sequence, clean lockfile install policy, RUN562 gate registration, and source artifact exclusions.
2. The new preflight executes the exact RUN562 onboarding checker and requires its **110/110** summary. It does not relax, skip or rewrite any onboarding control.
3. Registered RUN576 in both `prebuild:checks` and `verify:static`, so the release contract is checked before deployment and in static verification.
4. Kept the application version and existing lockfile version unchanged; no unrelated release-number churn was introduced.

## Validation

- RUN562 source contract: **110/110**.
- RUN562 device-PIN runtime: **15 invariants passed**.
- RUN571 PIN UX: **12/12**.
- RUN572 engagement: **14/14**.
- RUN573 roster pagination: **13/13**.
- RUN574 unique viewers: **9/9**.
- RUN575 search/filter: **24/24**.
- Release hygiene: **17/17**.
- Vercel build hygiene: **17/17**.
- Next.js project-root guard: passed.
- Vercel cache preparation: passed.
- Prebuild dry-run: **545 checks** before RUN576 registration; **546** expected after registration.

## Not yet verified / operational actions

- Full prebuild, dependency-backed TypeScript check, ESLint, and Next.js production build require Node `24.15.0` and installed dependencies; the current local environment has Node `22.16.0` and no `node_modules`.
- No GitHub commit SHA was supplied, so the failed Vercel artifact could not be matched to RUN575.
- No Git push, Vercel deployment, Supabase migration, secret update, or hosted environment mutation was performed.
- After pushing this candidate, confirm the Vercel deployment uses the new commit SHA and Root Directory `.`. If the onboarding gate fails again, the RUN576 diagnostic will print each release-contract mismatch and the actual RUN562 summary.

RUN547 remains the accepted baseline until explicit user approval of a newer candidate. RUN576 is review-only; production remains **NOT APPROVED**.
