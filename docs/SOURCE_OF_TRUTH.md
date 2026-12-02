# GreenHaven source of truth

**Authoritative user-supplied project:** `GREENHAVEN-0.338.200-RUN547-DISCOVERY-COMMUNITY-SECOND-PASS-2026-12-01-1.zip`  
**Package:** `gh-connect@0.338.200`  
**Current source version:** `0.338.202`
**Note:** this is the current review candidate version; the accepted RUN547 archive remains `0.338.200`.
**Current review candidate version:** `0.338.202`
**Accepted source archive:** RUN547 (`0.338.200`); RUN549 is the current review candidate.  
**Accepted baseline:** RUN547, uploaded by the user on 1 December 2026.

The user explicitly designated RUN547 as the source of truth. It supersedes all earlier project archives, candidate baselines and source-of-truth statements wherever they conflict. Preserve the established Next.js, Supabase and Pi architecture and existing authorization, financial, membership, RLS and durable-state boundaries.

## Current review candidate

RUN549 (`gh-connect@0.338.202`) is the current generated review candidate. It repairs the deployment-reported pending Community join-request type error and hardens Home/Feed pagination, search, duplicate suppression and Community request-cache normalisation. RUN549 is not accepted as the new source of truth until the user explicitly approves it.

See `docs/UPGRADE-WORKLOG-0.338.202.md` and `docs/releases/release-0.338.202-run549.md`. Historical RUN548 details remain in `docs/UPGRADE-WORKLOG-0.338.201.md`. RUN549 records the current source-only increment and is not yet accepted as the authoritative baseline.

No SQL migration was added or applied. No Supabase mutation, Git push, Vercel deployment or secret change occurred. Production remains **NOT APPROVED** pending supported Node 24 build, Testnet, two-account and device acceptance.

## Legacy documents

Historical release records and verification fixtures are retained as legacy documents for traceability. Their old version pointers do not override the authoritative RUN547 archive or this current source-of-truth record.

## Historical Testnet evidence — RUN333

The following marker is retained solely for legacy verification and does not describe the current source baseline: **RUN333 — Existing Testnet security reconciliation** recorded 46 entries in its historical Testnet snapshot. This historical evidence is not a claim that the present Testnet database has the same state.

## Historical roadmap marker — RUN329

Legacy verification marker only: **RUN329 Phase 4 source closeout and Phase 5 five-run / 50-upgrade programme**. This describes an earlier roadmap checkpoint and is not the current RUN549 scope or source version.

Production remains NOT APPROVED until supported-runtime build, Testnet and device/two-account acceptance are complete.

Release execution requires explicit operator approval. No production database, provider configuration, Git remote or deployment target has been mutated by this source-only review.

This source-only candidate does not imply a remote push. It does not push to GitHub, deploy to Vercel, apply migrations or mutate live provider/database state.
