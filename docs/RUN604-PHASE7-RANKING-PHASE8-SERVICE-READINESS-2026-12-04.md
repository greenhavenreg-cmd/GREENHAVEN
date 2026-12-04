# RUN604 — Phase 7 ranking evaluation and Phase 8 service readiness

## Implemented in source

- Integrated bounded round-robin exposure into the mounted Universal Search adapter. It now evaluates every requested vertical instead of stopping after the first category reaches the limit, preserves relevance order within each vertical, and prevents a single dense vertical from monopolizing the first page. Added a reusable `rankCrossVertical` helper to the unified search engine that reuses existing visibility, block, mute, suspension, deleted-content, location and verified-only filters.
- Added offline ranking evaluation metrics: precision@k, recall@k, NDCG@k and vertical exposure gap. The metrics intentionally avoid protected or sensitive user attributes.
- Added a service-by-service readiness register generated from the canonical ecosystem service registry. Each service receives an accountable operating team, support queue, named-role owner placeholder, SLA class and explicit activation evidence checklist. This metadata does not change `ACTIVE`, `BETA`, `COMING_SOON` or `UNAVAILABLE` states.
- Added executable regression coverage for privacy-preserving cross-vertical ranking, relevance metrics and service ownership coverage.

## Provider refund and operator authorization decisions

- Pi marketplace refunds must use a separate Testnet A2U transfer to the original buyer's Pi UID, with the original order/payment binding, amount, network, recipient, provider payment ID, verified transaction and completed provider status independently re-read through the official `pi-backend` SDK before recording. This is a new outgoing payment, not a reversal of the buyer's original incoming payment. Mainnet remains disabled.
- GHC marketplace refunds must be a dedicated idempotent buyer-wallet credit in the canonical GHC ledger, bound to the original GHC spend reference and order. A seller-net marketplace adjustment alone is not a buyer refund.
- Neither path is activated in RUN604. The current schema lacks the durable refund execution/recipient workflow needed to safely orchestrate these actions. The generic operator endpoint remains request-only.
- Human operators must authenticate with a GreenHaven server session, hold an explicit active operator role, complete recent session-bound step-up, and have actor identity derived server-side. The existing shared operator key remains a service principal for automation only; it is not a human identity.

## Deferred database work (migration hold remains active)

The schema work required to complete the provider refund execution journal, human operator role/approval registry, operator action audit journal, and immutable moderation audit trigger is not applied or rehearsed in this increment. It must be generated as a canonical Supabase migration after Phase 10's migration hold is lifted, then tested against a disposable PostgreSQL database before any Testnet database.

## Acceptance still outstanding

- Provider refund execution/reconciliation for PI and GHC, including duplicate/replay and concurrency tests.
- Human operator role grants, step-up enforcement and dual-control approval for high-risk actions.
- Immutable moderation audit database trigger and full case lifecycle migration acceptance. Existing report create/resolve RPCs already append report lifecycle entries, but the moderation log does not yet have a dedicated database immutability trigger.
- Calibrated relevance judgments, live ranking experiments and vertical fairness review; offline metric primitives are now available but not a ranking-quality certification.
- Human-named service owners, staffed support queues, service-specific SLA commitments and operational runbooks; current registry records accountable teams/queues as product ownership metadata, not staffed commitments.
- Node 24.15.x dependency-backed typecheck/lint/build, Pi Browser, two-account and device acceptance.

No migrations, provider calls, wallet/ledger mutations, Git pushes or deployments were performed. RUN547 remains the accepted baseline; RUN604 is a source-only review candidate and is NOT production-approved.

## Post-delivery audit corrections (source-only)

- Cross-vertical interleaving is now relevance-aware and shared between the engine and the mounted adapter; the earlier adapter loop could stop early after skipping a duplicate and ordered verticals without regard to relevance.
- Ranking metrics: NDCG@k accounts for relevant results that were not returned; exposure gap can include verticals with zero exposure; declared rank order is respected. These remain offline primitives, not a ranking-quality certification.
- Release gates that pinned the earlier package version `0.338.224` now accept the current `0.338.x` version; the RUN434 outbox gate recognises the RUN598 canonical outbox migration; the worklog satisfies the Run #301 / Phase 1-12 gates.
- Previously unwired security/financial gates are now enforced in `verify:static` and `prebuild:checks`.
- Verified in a Node 22 sandbox without dependencies: all `verify:static` commands pass. The Node 24.15.0 runtime check and the TypeScript-dependent JSX duplicate-props gate cannot run here and remain open, as do typecheck, lint, Next.js build, database rehearsal and device acceptance. Production remains NOT APPROVED.


## Additional release-gate remediation

The static RLS coverage checker was present and passing but was not wired into either `verify:static` or `prebuild:checks`. RUN604 audit remediation now runs it at the start of both chains, so missing explicit RLS enablement and unreviewed no-policy tables fail the standard static/prebuild gates. This is a source inventory check only; it does not connect to or certify any deployed database.
