# RUN600 — Phase 9 operator audit identity hardening

**Package:** `gh-connect@0.338.232`  
**Parent:** RUN599 / `0.338.231`  
**Scope:** Phase 9 — privileged control-plane audit attribution  
**Status:** Source implementation increment; not a release certification.

## Change

Treasury investigation case writes previously accepted an `actor` string from request JSON. A caller holding the operator API key could therefore label a case history entry with an arbitrary human identity. The route now ignores caller-supplied actor identity and writes the canonical `service:operator-key` audit principal, matching the existing operator dispute/refund audit convention.

The Treasury UI no longer asks an operator to type an identity that the server cannot verify. It explains that the current shared-key boundary records a service principal. This is intentionally honest: a shared secret authenticates a service credential, not an individual human. Individual attribution requires a later operator-session/SSO identity contract and must not be simulated with a free-text field.

## Preserved controls

- Operator-key authorization remains mandatory.
- Case payload size, field bounds, status/priority allowlists and no-store response policy remain in place.
- Case history remains an investigation/audit record; it does not mark a payment paid, release a reservation, mutate a wallet, or change an entitlement.
- No migration was added or applied. No live database, provider, wallet, GitHub or Vercel state was changed.

## Verification

`node scripts/check-run600-phase9-operator-audit-identity.mjs` — 10/10 source-contract checks.

Additional focused verification passed: Phase 9 membership foundation 18/18, experience 23/23, session safety 15/15, release gate 16/16, consumer audit 8/8, wallet transaction integration 41/41, Pi intent security 19/19, settings 15/15, Marketplace 20/20, Seller Centre 9/9, SKU variants 26/26, fulfilment 28/28, charity/utility 10/10, creator commerce 15/15, Phase 9 coordinated release acceptance 24/24, and RUN598 outbox contract 12/12. Phase 7 matching/search focused gates also passed. Migration source inventory is synchronized at 262/262, and database source contract is 175 tables / 262 migrations. The full `npm run verify:static` execution exceeded the available 300-second window before returning an exit code; it is not claimed as a full-suite pass.

## Phase 9 work remaining

This increment does not close Phase 9. Remaining control-plane work includes operator human-session attribution/step-up, privileged route inventory and authorization matrix, immutable audit-event coverage across all sensitive actions, moderation/report case lifecycle, analytics taxonomy and privacy-safe durable aggregation, health/readiness semantics, worker queue operations, support/legal content review, and operator incident/reconciliation runbooks. Durable analytics storage and database-level audit guarantees require later migration preparation/rehearsal; migrations remain unapplied until after Phase 10 per operator instruction.

## Acceptance boundary

Source checks are not a substitute for dependency-backed Node 24.15.x typecheck/lint/build, database migration rehearsal, multi-role authorization tests, incident exercise or Testnet acceptance. Production is not approved by this run.
