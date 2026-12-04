# Current build context — RUN625 review candidate (2026-12-04)

CURRENT BUILD CONTEXT: the user-designated RUN624 archive is the authoritative source baseline. RUN625 is a source-only review candidate derived from that exact archive; earlier RUN604/RUN547 and prior run records remain historical lineage only.

- Authoritative user-supplied baseline: `GREENHAVEN-0_338_236-RUN624-PREBUILD-CHECK-FIX-2026-12-04.zip`.
- Current review candidate: RUN625 (`gh-connect@0.338.236`), derived directly from RUN624.
- Current source version:** `0.338.236` (no version bump).
- Historical migration closeout lineage: `docs/PHASE-7-8-HARMONIZED-PROGRAM-2026-11-24.md` remains available for traceability; it does not supersede RUN624.
- RUN625 repairs the typed messaging inbox refresh contract, removes undeclared inbox loader calls, preserves last-known inbox state on refresh failures, and corrects affected React memo/effect dependencies.
- RUN625's 11/11 source-contract regression check is registered in `prebuild:checks` and `verify:static`. The RUN496 voice-note check was updated to accept the current stable retry ID argument without weakening idempotency.
- Focused contracts: RUN545 37/37, RUN621 9/9, RUN623 11/11, RUN624 11/11, RUN496 4/4 and RUN625 11/11.
- Full supported-runtime acceptance remains open: Node `^24.15.0` dependency-backed prebuild, typecheck, lint, Next.js production build, browser/device, two-account and Testnet operational acceptance. The available sandbox runtime is Node 22.16.0 and cannot certify these gates.
- Preserve existing Next.js, Supabase and Pi architecture, authorization, financial, membership, RLS and durable-state boundaries. Pi-funded GHC acquisition and paid business checkout remain gated.
- No GitHub push, Vercel deployment, production database write, migration, secret rotation, provider mutation or scheduler activation has been performed.

## Immediate next work

Run the complete prebuild, typecheck, lint and production build on Node 24.15.x. Then complete browser/device and real two-account E2E, accessibility, measured performance, migration-history reconciliation without applying migrations, disposable PostgreSQL rehearsal in an authorized window, and Testnet/operator acceptance. Keep financial release gates closed until their independent evidence is complete.

RUN604 adds offline Phase 7 ranking evaluation primitives and a privacy-preserving cross-vertical ranking helper, plus Phase 8 service-by-service accountable-team/support-queue/readiness metadata. These additions do not claim live ranking quality, staffed support ownership or service activation. Provider refund design is now fixed: Pi uses a distinct Testnet A2U payment to the buyer and GHC uses a dedicated idempotent buyer-wallet ledger credit; neither is enabled until durable execution schema and provider verification are implemented. Human operator sessions require explicit role grants and recent step-up; the existing shared key remains a service principal. Moderation report create/resolve already appends lifecycle entries, but immutable database audit enforcement remains migration-dependent.

## Immediate next work

Continue Phase 10 platform-wide acceptance: supported Node 24.15.x dependency-backed CI, browser/device/Pi Browser accessibility and performance evidence, migration-history reconciliation without applying migrations, disposable PostgreSQL rehearsal after the user-authorized migration window, and Testnet/operator evidence. Phase 9 source gaps remain documented and must not be represented as closed. Keep all Supabase migrations unapplied until after Phase 10.

RUN604 (`0.338.236`) continues the full Phase 1–10 source audit. It blocks unverified refund outcome recording through the generic operator route and registers the Phase 26 operational execution regression in both static and prebuild gates. The trusted provider verification adapter remains an explicit open requirement.
