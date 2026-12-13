# RUN685 — World-Class Experience Transformation and Vercel Regression Repair

**Candidate version:** `0.338.269`  
**Baseline:** `0.338.269` / RUN684 archive uploaded 2026-12-12  
**Scope:** Product-wide visual system and presentation only.

## Why this release exists

The accompanying 584715.mp4 recording shows a Testnet-style experience (GHC balance rail and the Pi/GHC selector) served from `ven-mauve.vercel.app`. That recording does not demonstrate the RUN684 Mainnet-only wallet presentation. The source archive already contains the Ecosystem hero and several RUN684 component-level presentation hooks, while the recording shows older-looking surfaces. This is a source/deployment parity issue as well as a design-quality issue; do not assume the recording was produced from this exact archive.

## Changes

- Added `app/gh-world-class-run685.css`, a cohesive evergreen, warm-metallic and soft-paper visual language for the active application shell.
- Applied one shared visual hierarchy to Ecosystem, Profile, Wallet, Messages, Marketplace, Communities, Matches and Feed.
- Refined the Ecosystem directory hero and category tiles, with a clear editorial entry point rather than repeating directory chrome.
- Reduced profile cover dead space and strengthened the identity-first profile hierarchy.
- Elevated the wallet balance surface without changing ledger authority, currency separation, payment flows or transaction actions.
- Tightened the Messages header and filter density; improved conversation and empty-state presentation.
- Refined marketplace listing surfaces and catalogue rhythm, plus community/feed card consistency.
- Kept bottom navigation in normal document flow, with no new overlay shadow band or scroll-dependent geometry changes.
- Added `data-gh-release="run685"` to the app shell for reliable deployment/version verification and exposed `gh-experience-release=RUN685` metadata.
- Added a focused static contract checker.
- Follow-up repair: restored the original RUN607 compact-card contract (8.1rem category cards and 6.4rem service cards), removed oversized mobile CSS overrides, and added a dedicated responsive/accessibility regression gate.
- Follow-up polish: refined Feed media/card surfaces, Discovery horizontal controls, Messages conversation focus treatment, Marketplace and Community card surfaces, and the Wallet Pi selector keyboard-focus state.
- CI failure repair: Phase 12 final integration readiness now parses the `MAINNET_ONLY` migration class as part of the canonical source manifest and verifies its class count alongside the other four classes. This fixes the 27/28 failure without changing migration status or treating the Mainnet-only SQL as applied.
- Messages accessibility: inbox filters now use roving tab focus, arrow-key navigation moves actual focus, and the selected filter is programmatically associated with its inbox panel.
- Package version remains `0.338.269` to preserve existing release-integrity contracts; the deployed shell marker remains RUN685. The RUN686-named follow-up checker is a quality gate, not a semver/package release bump.

## Explicitly unchanged

No database schema, migration, RLS policy, RPC, wallet authority, Pi payment route, GHC accounting, identity/session flow, authorization rule, checkout orchestration or Testnet/Mainnet environment contract was changed by this experience layer. No Mainnet or Testnet deployment configuration was edited.

## Verification status

- RUN685 static design contract: `node scripts/check-run685-world-class-experience.mjs` — PASS.
- Original RUN607 Ecosystem regression: 10/10 passed.
- RUN686 follow-up premium refinement contract: 19/19 passed, including inbox filter keyboard focus and tab/panel relationships.
- Phase 12 final integration/release readiness: 28/28 passed; canonical migration inventory matches all 277 SQL sources, including the single explicitly classified `MAINNET_ONLY` source.
- Wallet Phase 1 premium-home contract: 9/9 passed; Wallet Phase 5 integration gate: 19/19 passed.
- Phase 21 migration inventory validator now accepts the explicit `MAINNET_ONLY` classification while keeping the migration held for disposable PostgreSQL 17 rehearsal and approval; Phase 21 gate passes with 277 migrations.
- A diagnostic run of the 637 declared prebuild checks under Node 22.16.0 (bypassing the engine guard only for diagnosis) passes 634/637. The three local diagnostic failures are two optional checker dependencies unavailable without `npm ci`, plus the deliberate Node 24.15+ engine guard. This is not a valid release prebuild. Full Node 24.15.x dependency-backed typecheck, lint, production build and Playwright visual acceptance: **not certified in this environment**. The local runtime is Node 22.16.0, and the prebuild runner correctly refuses that runtime.
- Android/Pi Browser screenshots: **not yet captured from a RUN685 deployment**.
- Vercel deployment comparison: blocked until the connected Vercel app is authorized for team scope `green-haven-s-projects`.
- No GitHub push, Supabase migration or deployment was performed as part of this candidate preparation.

## Release acceptance

A preview must report `gh-experience-release=RUN685` in document metadata and its shell must contain `data-gh-release="run685"`. Compare that exact deployment with the supplied 720×1600 recording. Confirm the Mainnet project separately from Testnet: Mainnet must not display the GHC rail selector; Testnet must retain its existing GHC/Pi behavior. Do not promote either environment based on CSS/static checks alone.
