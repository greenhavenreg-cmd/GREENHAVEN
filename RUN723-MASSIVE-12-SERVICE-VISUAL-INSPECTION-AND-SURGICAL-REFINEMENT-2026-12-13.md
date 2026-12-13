# RUN723 — Massive 12-Service Visual Inspection & Surgical Refinement

Date: 2026-12-13  
Base candidate: `0.338.283-RUN722`  
Derived candidate: `0.338.283-RUN723`  
Status: **Source refinement and static acceptance contract added; full runtime/build/browser acceptance remains pending.**

## Scope and method

RUN723 builds on the RUN722 design foundation and adds a final, narrowly scoped screen-refinement layer. It does not replace existing product styling or rewrite business components. Each of the twelve roadmap service identities is explicitly mapped to a real component marker or canonical service-directory card and receives an individual accent identity.

### Twelve service audit map

| Service | Runtime source | RUN723 treatment | Availability caveat |
|---|---|---|---|
| Marketplace | `components/ghc/marketplace-screen.tsx` | Listing/cart surface and service accent | Existing checkout/payment rules untouched |
| Community & Feed | `components/ghc/enhanced-feed-screen.tsx`, `communities-screen.tsx` | Feed/community cards and content hierarchy | Existing engagement contracts untouched |
| Wallet | `features/wallet/wallet-screen.tsx` | Financial figures, wallet cards and controls | Ledger, payments, withdrawal logic untouched |
| Jobs | `components/ghc/jobs-education-discovery-screen.tsx` | Opportunity card hook and empty/error states | Catalogue API previously recorded as absent |
| Education | same discovery screen | Course card hook and empty/error states | Catalogue/enrollment API previously recorded as incomplete |
| Events | `components/ghc/events-discovery-screen.tsx` | Event cards | Existing RSVP flow retained |
| Transport & Logistics | `components/ghc/transport-hospitality-discovery-screen.tsx` | Coming-soon hero and planned-capability tiles | Remains coming soon; no booking |
| Hospitality | same discovery screen | Separate hospitality accent and capability tiles | Remains coming soon; no booking |
| Intellectual Marketplace | `components/ghc/greenhaven-ecosystem-screen.tsx` | Canonical service-directory card identity | Remains coming soon; no IP transaction workflow |
| Charity & Impact | `components/ghc/charity-impact-screen.tsx` | Impact record card hook | Read-only impact-history scope retained |
| GH Chat / Messages | `components/ghc/message-screen.tsx` | Inbox/thread surfaces and controls | Messaging behavior untouched |
| OpenMind AI | `components/ghc/greenhaven-ecosystem-screen.tsx` | Canonical directory card identity | Remains coming soon; no AI workflow activated |

## Surgical source changes

- Added `app/gh-screen-refinement-run723.css`, imported after RUN722.
- Added stable visual hooks to Jobs/Education result cards and honest empty states.
- Added event-card hooks to the existing Events cards.
- Added capability-card and preview-hero hooks to Transport/Hospitality discovery.
- Added an impact-record hook to the Charity read-only surface.
- Added `scripts/check-run723-12-service-visual-refinement.mjs` and `npm run check:run723-ui`.
- Styling covers module accent tokens, heading hierarchy, restrained pearl surfaces, card depth, selective technical stripes, responsive rhythm, visible focus, 44px control minimums, and reduced-motion preferences.

## Safety boundaries

Presentation-only. No API endpoint, fetch contract, auth/session behavior, Pi SDK permission, wallet ledger, payment/payout operation, marketplace inventory/order mutation, messaging delivery, database schema, SQL migration, Supabase project setting, or service availability state was changed. Existing coming-soon and unconnected-catalog messaging remains intact.

## Verification status

- Source archive ZIP integrity before extraction: PASS.
- RUN723 static source contract: **36/36 PASS** after final marker refinements.
- JSX safety: **PASS** (1,305 files scanned).
- RUN663 experience-quality contract: **19/19 PASS**.
- RUN720 signature-stripe contract: **8/8 PASS**.
- `npm run verify:static`: stopped at an existing release-metadata assertion in RUN638 (**56/57** checks). `package.json`/lockfile identify `0.338.283`, while `lib/app-release.ts` and release parity/Mainnet contracts remain `0.338.282`. This mismatch predates RUN723; it was not silently changed because doing so would alter release identity and Mainnet release-gate metadata.
- Prebuild, typecheck, ESLint, Next production build, Playwright visual regression, Android/Pi Browser validation: **not run / blocked**. Local runtime is Node 22.16.0 versus required `^24.15.0`; `node_modules` is absent. Vercel project configuration is Node 24.x, so use its supported runtime for the remote build after a reviewed commit.
- Connected Vercel Testnet project's latest deployment is READY but built from `greenhavenreg-cmd/GREENHAVEN` `testnet` commit `c9405c5f29773c8a78a0e8c10664e8df31cfabd8`, not this local RUN723 candidate. The latest observed production deployment is ERROR on `main` commit `54aaed7e01c2b70c1720c0b40270eb42597ccaa9`. No deployment was triggered.
- GitHub repository access was confirmed for `greenhavenreg-cmd/GREENHAVEN`; no branch write, commit, or push was performed. Supabase Testnet and Mainnet projects are both `ACTIVE_HEALTHY`; security advisor snapshots returned 42 informational `RLS Enabled No Policy` findings on Testnet and 3 on Mainnet. No schema or database changes were made.
- No GitHub commit/push, Vercel deployment, or Supabase mutation performed.

## Release gate

RUN723 remains a derived candidate until a browser-based visual inspection of all twelve service experiences is completed and the exact archive passes the required Node 24.15+ prebuild, typecheck, lint, full static suite, production build, and authenticated responsive Playwright run. The user's RUN721 archive remains the user-provided source of truth; RUN722 and RUN723 are derived working candidates.
