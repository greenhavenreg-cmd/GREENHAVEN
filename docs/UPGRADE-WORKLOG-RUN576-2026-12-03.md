# Upgrade worklog — RUN576 / 0.338.224

1. Reopened the exact uploaded RUN575 archive and inspected the failing RUN562 checker, its 110 controls, the onboarding runtime test, the prebuild manifest, package metadata, Vercel configuration and CI runtime pinning.
2. Reproduced RUN562 locally: **110/110** controls passed; the device-PIN runtime test passed **15 invariants**. The deployment's `109/110` failure is not reproducible from this archive.
3. Identified the tenth `ReleaseAndAccessibility` control as package-lock version synchronization; the uploaded source currently has package, lockfile and app release version aligned at `0.338.224`.
4. Confirmed that `BUILD_UTILS_SPAWN_1` is the wrapper failure caused by prebuild exit, not a standalone Next.js compilation error.
5. Added a dedicated deployment preflight that checks version/lock integrity, Node pinning, Vercel root/cache/build/install contracts, and the actual RUN562 110/110 result.
6. Registered the preflight in both prebuild and static verification without bypassing or weakening any gate.
7. Preserved the existing release version and all application/domain logic; no database migration or production setting was changed.

## Verification

Focused RUN562/RUN571/RUN572/RUN573/RUN574/RUN575 checks, release hygiene, Vercel build hygiene, Next.js root guard and cache-preparation command were run. The new RUN576 preflight and post-registration 546-check dry-run are to be run in the next validation pass. Full supported-runtime prebuild/build remains blocked in this environment because it has Node 22.16.0 rather than Node 24.15.0 and does not contain `node_modules`.

No GitHub push or Vercel deployment was performed. RUN547 remains accepted; RUN576 is a review candidate only; production remains **NOT APPROVED**.
