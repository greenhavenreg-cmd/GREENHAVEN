# GreenHaven GH-CONNECT — RUN561 Membership Benefit Integration

**Package:** `gh-connect@0.338.214`  
**Current source version:** `0.338.214`  
**Review candidate:** RUN561, derived from RUN560 (`0.338.213`)  
**Accepted source of truth:** RUN547 (`0.338.200`)  
Production status: **NOT APPROVED**

RUN561 consolidates membership tier limits in a canonical shared policy and adds an authenticated server-authoritative benefits snapshot for destination features. It validates expiry, entitlement inclusion, rollout truth and VVIP-over-VIP progression. Unimplemented benefits remain disabled until their actual feature consumers ship.

RUN560 repairs the exact Rewards TypeScript failure reported by Vercel: achievement rows now resolve against the canonical achievement catalogue and include the full required definition fields. It also consolidates Membership privileges into a pure shared catalogue, adds server-authoritative feature-level checks, and applies the VVIP `creator_business_tools` entitlement to optional business-page messaging before GHC spend. Basic messaging remains free. Every entitlement and numeric plan limit now has a rollout state shown in plan, comparison, purchase and success UI; unreleased links are suppressed and purchase requires explicit acknowledgement. Unsupported utility effects remain fail-closed until their durable activation paths are implemented.

- RUN561 Membership benefit integration: **130/130 source controls** across thirteen areas; policy runtime test: **25 invariants**. RUN560 compatibility: **120/120**; Rewards and legacy Membership regression tests remain passing.
- RUN559 Membership/build compatibility: 80/80.
- RUN558 Rewards deep-hardening regression contract: 73/73.
- RUN547 remains the accepted baseline; RUN560 is a review candidate only.

## Build and verification boundary

The supplied Vercel run passed all 523 prebuild checks and compiled Next.js successfully, then failed semantic type checking in `components/ghc/rewards-centre-screen.tsx`. RUN560 fixes the incomplete achievement row at the canonical data boundary. Full `npm run verify:static` passed; prebuild dry-run discovered 525 checks. The local workspace has Node 22.16.0 and no installed dependencies; this project requires Node `^24.15.0`. A supported-runtime `next build`, dependency-backed typecheck/lint and live Testnet/device acceptance remain unverified. Please run the Vercel build on RUN560 to confirm the original type failure is resolved.

No SQL migration was added or applied. No Supabase mutation, Git push, Vercel deployment or secret change was performed. Production remains **NOT APPROVED**.

See `docs/RUN561-MEMBERSHIP-BENEFIT-INTEGRATION-2026-12-02.md` and `docs/UPGRADE-WORKLOG-0.338.214.md`.

See `docs/RUN560-MEMBERSHIP-ENTITLEMENT-HARDENING-2026-12-02.md`, `docs/UPGRADE-WORKLOG-0.338.214.md`, `docs/PROJECT_TRUTH.md` and `docs/SOURCE_OF_TRUTH.md`.
