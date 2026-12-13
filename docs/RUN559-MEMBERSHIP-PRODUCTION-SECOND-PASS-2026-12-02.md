# RUN559 — Membership production second pass and Vercel build-root repair (2026-12-02)

## Scope

RUN559 is a review candidate derived from RUN558 (`0.338.211`). It audits the Membership screen, its empty/loading/degraded states, the plan catalogue and comparison flow, the payment confirmation and recovery lifecycle, and the authenticated Membership API boundaries. It also repairs the package-level Vercel build entrypoint so it cannot silently skip the repository's build preparation and prebuild lifecycle.

## Membership changes

- **Server authority:** optional local domain-cache synchronization is isolated from the authoritative status request. A cache exception no longer downgrades a valid server entitlement to an unavailable state.
- **Recovery truth:** recovery now performs a second status read and requires a non-degraded, active VIP/VVIP entitlement matching the recovered tier before success notifications or celebrations are emitted. Recovered payment source is derived from the confirmed entitlement instead of always being described as Pi.
- **Account and request safety:** status message timers are cleared on replacement and unmount; lifecycle rows validate IDs, dates and bounded source labels; the lifecycle feed remains independently abortable and account-reset.
- **Activity and empty states:** verified history has distinct loading, unavailable and empty states, a route into plan discovery, bounded event presentation and source context.
- **Plan discovery:** search is bounded to 80 characters, clearable, and announces result counts. The no-results state offers a real reset action. Filter wording now describes the plan list accurately.
- **Plan accessibility:** plan layout selection uses tab semantics, the active content is a labelled tabpanel, benefit expansion exposes expanded/controlled state, and FAQ disclosures have explicit trigger/panel relationships.
- **Status presentation:** stale server-confirmed status is explicitly identified; unavailable status is not represented as a Free entitlement, and paid purchases remain gated until status is confirmed.
- **Existing financial boundaries preserved:** GHC and Pi prices remain separate catalog values; membership remains prepaid/non-recurring; server-verified payment and server entitlement reads remain the grant authority; downgrade protection remains server-side. No membership SQL migration was added or applied.

## Vercel build-entrypoint repair

- `vercel-build` now runs `scripts/check-next-project-root.mjs`, the existing stale Webpack-cache preparation, then `npm run build`. The `npm run build` lifecycle continues to invoke the configured `prebuild` checks.
- `vercel.json` uses the same root guard before its preparation and build command.
- The root guard verifies the Next.js dependency and an App Router or Pages Router entrypoint and emits an actionable diagnostic when Vercel's Root Directory is wrong.
- The supplied deployment log still cannot establish whether the Vercel dashboard Root Directory is configured correctly or whether commit `ac534e6` contains the same source tree. The uploaded source archive contains `app/page.tsx` at repository root. If the Vercel Root Directory points to a subfolder, set it to `.`; if commit `ac534e6` differs from this source, deploy the intended RUN559 source after review.

## Ten-control audit matrix

The focused source contract groups 80 controls across eight areas (10 each): (1) server-authoritative status and account identity; (2) activity/lifecycle history; (3) plan catalogue and discovery; (4) comparison and term pricing; (5) purchase review and payment safety; (6) recovery and truthful success; (7) empty/loading/offline/accessibility states; and (8) Vercel root detection and release hygiene. Some controls are retained safeguards that this increment re-audits, not all newly introduced features.

## Verification

- RUN559 focused Membership/build contract: 80/80 (after final run).
- Existing RUN558 Rewards, RUN557 Profile/Community, RUN556 Profile Community, documentation hygiene, release hygiene, project truth and dependency-lock checks are run separately and recorded in the final worklog.
- Root guard is verified against the source archive's root `app/page.tsx`.
- TSX syntax transpilation and static checks are recorded in the worklog.
- Full supported-runtime build/typecheck/lint and live Testnet/browser/device acceptance remain required. Workspace Node is 22.16.0 while the project requires Node `^24.15.0`; do not treat source checks as a full build.

## Release boundary

RUN547 (`0.338.200`) remains the user-accepted source of truth. RUN559 (`0.338.212`) is a review candidate only. Production remains **NOT APPROVED**. No Git push, Vercel deployment, Supabase mutation, migration application or secret change was performed.
