# GreenHaven source of truth

**Authoritative user-supplied baseline:** RUN547 (`0.338.200`), explicitly accepted by the user.  
**Current review candidate:** RUN550 (`gh-connect@0.338.203`), derived through RUN549 (`0.338.202`).  
**Current source version:** `0.338.203`.

RUN547 remains the accepted user-designated source of truth. RUN549 and RUN550 are generated review candidates and do not replace RUN547 until the user explicitly approves a candidate. RUN550 includes the Pass 40 canonical-navigation documentation repair and the composer/Community hardening described in `docs/RUN550-COMPOSER-COMMUNITY-HARDENING-2026-12-02.md`.

Preserve the established Next.js, Supabase and Pi architecture and existing authorization, financial, membership, RLS and durable-state boundaries. Community membership and Community Chat participation remain separate. The visible six-item bottom navigation is Home · Discover · Messages · Communities · Cart · Profile; Matches remains a secondary/deep-link tab and Wallet remains an overlay.

No SQL migration was added or applied. No Supabase mutation, Git push, Vercel deployment or secret change occurred. Production remains **NOT APPROVED** pending supported Node 24 build, Testnet, two-account and device acceptance.

## Legacy documents

Historical release records and verification fixtures are retained for traceability. Their old version pointers do not override the accepted RUN547 baseline or this current candidate record.

## Historical Testnet evidence — RUN333

The following marker is retained solely for legacy verification and does not describe the current source baseline: **RUN333 — Existing Testnet security reconciliation** recorded 46 entries in its historical Testnet snapshot. This historical evidence is not a claim that the present Testnet database has the same state.

## Historical roadmap marker — RUN329

Legacy verification marker only: **RUN329 Phase 4 source closeout and Phase 5 five-run / 50-upgrade programme**. This describes an earlier roadmap checkpoint and is not the current RUN550 scope or source version.

Release execution requires explicit operator approval. This source-only candidate does not push to GitHub, deploy to Vercel, apply migrations or mutate live provider/database state.
