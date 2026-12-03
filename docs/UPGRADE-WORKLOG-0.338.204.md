# Upgrade worklog — 0.338.204 / RUN551

RUN551 is a review candidate based on RUN549. It repairs the Pass 40 navigation documentation mismatch and hardens the unified post composer plus community polls, events, resources and guidelines. See `docs/RUN551-COMPOSER-COMMUNITY-HARDENING-2026-12-02.md` for exact changes and verification boundaries.


## RUN551 poll-status prebuild repair

The Community poll accessibility prebuild check failed because its regex still expected an obsolete `const status = typeof poll.status` source shape. The implementation already normalizes status with trim/lowercase, an explicit known-status allowlist, an `unavailable` fallback, and an active-state vote gate. Updated the checker to assert those real invariants. Focused poll check: 10/10. Project-truth check: 11/11. Dependency lock integrity: passed. Full Node 24 prebuild/build remains outstanding; local Node 22.16.0 is unsupported.
