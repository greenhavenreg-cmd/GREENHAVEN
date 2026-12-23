# Phase 5 closure record and Phase 6 security review — Testnet

**Date:** 2026-12-23  
**Environment:** Testnet only  
**Review branch:** `phase6-security-review-testnet-20261223`  
**Phase 5 source:** `phase5-governance-integrity-complete-testnet-20261223`

## Phase 5 closure decision

Phase 5 is complete **as a non-persistent Testnet policy experiment**. The delivered scope comprises proposal lifecycle helpers, immutable-vote policy helpers, defensive vote tallying, bounded explainable reputation calculations, creator-integrity attestations, source-policy checks and executable regression coverage wired into `pretypecheck`.

A final code inspection identified a delimiter-collision risk in the vote-tally deduplication key and insufficient runtime filtering of malformed vote choices. The Phase 5 branch now uses a JSON tuple key and ignores malformed tally records. Regression coverage includes identifiers containing delimiters and an invalid choice. The updated Phase 5 regression script ran as part of the successful CI pretypecheck on commit `a9867ede43679e23898a59e6a5ea5007d0ade548`; the full CI run, including static verification, TypeScript, lint and build, passed.

**Phase 5 is not production governance.** It has no database persistence, API authorization, RLS, atomic write boundary, Sybil resistance, appeals workflow, or independently verified reputation-event ingestion. A `verified: true` field in a pure helper is data supplied by its caller, not cryptographic proof. Creator review helpers do not themselves authenticate reviewer roles. No reputation or governance result may affect funds, escrow settlement, payout, membership, ranking, account access or other economic eligibility.

## Phase 6 — initial independent-review findings

This is an initial source-level review and test plan, not an independent third-party audit or a completed operational acceptance.

### Findings requiring remediation or evidence

0. **RPC transaction-hash proof — FIX APPLIED, CI PENDING.** The earlier success helper treated a missing RPC-returned transaction hash as if it matched the requested hash. It now requires an explicit `txHash` returned by the pinned Pi Testnet RPC and an exact case-insensitive match; the Phase 6 static guard rejects the old fallback.

1. **Vote persistence and race safety — BLOCKER.** A pure helper cannot enforce one-person-one-vote across concurrent requests. Before any live use, derive voter identity from authenticated server context, persist votes transactionally, and enforce a unique database constraint on `(proposal_id, voter_id)`. Exact retries must be idempotent; conflicting retries must be rejected at the database boundary.
2. **Reputation provenance — BLOCKER.** The `verified` boolean is not proof. Only server-generated, immutable, uniquely identified events from authoritative completed-trade and moderation records may enter the calculation. Add provenance, replay protection, correction/appeal handling and auditable recomputation.
3. **Creator-review authorization — BLOCKER.** Reviewer separation in the helper is not role authorization. Enforce moderator permissions server-side, prevent self-review and collusion where practical, retain a reasoned audit trail, and provide creator challenge/appeal paths.
4. **Tally validation — FIX APPLIED, TEST EXECUTION PENDING.** Deduplication now uses an unambiguous JSON tuple key and invalid choices are excluded. Run the Phase 5 regression script and full TypeScript checks before acceptance.
5. **Sybil, fairness and privacy — OPEN.** Define eligibility, identity uniqueness assumptions, abuse controls, evidence access/retention, data minimization, moderation conflicts and bias monitoring before real community decisions.
6. **Operational resilience — OPEN.** No persistent event inbox, worker, retry/dead-letter handling, alerting, audit dashboard or recovery drill is delivered by Phase 5.

### Required Phase 6 test evidence

- Run `scripts/test-phase5-governance-integrity.mjs` and all existing pretypecheck guards.
- Run `npm run typecheck`, `npm run lint`, `npm run build`, dependency audit and repository static/prebuild checks.
- Add adversarial tests for concurrent vote insertion, duplicate event replay, malformed records, unauthorized reviewers, changed evidence, timestamp boundaries and deterministic recomputation.
- Review Supabase schema/RLS and API authorization before adding persistence; test with buyer/member, seller/creator, moderator and unauthenticated roles.
- Verify that Testnet-only flags, RPC, contract IDs and Supabase project configuration cannot resolve to Mainnet.
- Conduct an independent smart-contract review before any contract deployment; no Phase 5 code is a deployed smart contract.

## Explicit exclusions

No Mainnet runtime, credentials, contract addresses, database, Vercel configuration or financial controls are changed. No database migration is applied. No Pi transfer, payout, refund, escrow settlement, membership grant or production deployment is authorized.

## Phase 6 status

**Implemented — automated boundary suite added; acceptance remains conditional.** The Phase 6 branch now adds an escrow authorization/dispute-freeze/settlement-boundary regression and static checks for Testnet RPC pinning, absence of Mainnet fallback and financial-settlement isolation. These checks are wired into Testnet `pretypecheck`; their CI run is pending. Live Testnet acceptance, persistence/RLS review, operational exercises and independent external security review remain open.


## Live Testnet Supabase review — read-only evidence (2026-12-23)

- Dedicated project `jhlsjnmfpakvibuuoygx` is `ACTIVE_HEALTHY`, PostgreSQL 17.12.0.000.
- The live project reports 279 applied migration records and 180 public tables; all 180 reported tables have RLS enabled.
- Supabase security checks completed with one informational finding: 42 tables have RLS enabled but no policies. A read-only ACL review confirmed none of those tables grant table privileges to `PUBLIC`, `anon`, or `authenticated`; 40 are explicitly service-role-granted and two have no grants in the inspected roles. This is consistent with a server-only boundary, but application authorization and service-role handling still require code review.
- The same ACL query found no public-schema `SECURITY DEFINER` functions executable by `PUBLIC`, `anon`, or `authenticated`.
- Performance checks reported informational unused-index findings (182 affected index entries); no performance warnings/critical findings and no health findings were returned.
- No schema, migration, data, grants, policies, storage buckets or project settings were changed during this review.
