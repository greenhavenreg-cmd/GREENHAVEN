# RUN655 — Atomic social/domain outbox producers

**Candidate:** `gh-connect@0.338.267`  
**Parent:** RUN654 (`0.338.266`)  
**Accepted baseline:** RUN547 (`0.338.200`) remains unchanged.  
**Status:** source-only candidate; migration is `REVIEW_REQUIRED`; not applied; not production-certified.

## Scope delivered

Added `supabase/migrations/20261207210000_run655_atomic_social_domain_outbox_producers.sql`.
It attaches producer triggers to the authoritative domain tables so the domain row
mutation and its outbox event are committed or rolled back together:

1. Community invitation created — `gh_community_invitations`
2. Community membership approved — `gh_community_members`
3. Community membership removed — `gh_community_members`
4. GH Chat message sent — `gh_messages`
5. Group conversation invited — `gh_conversation_members`
6. GH Chat message recalled — `gh_messages`
7. GHC transfer completed — posted `transfer_in` ledger row in `ghc_transactions`
8. GHC transfer reversed — committed `reversed` ledger row in `ghc_transactions`
9. Reward claim completed — posted earned claim/reward ledger row in `ghc_transactions`
10. Membership entitlement activated — active VIP/VVIP entitlement
11. Membership entitlement renewed — active entitlement expiry extension
12. Pi payment intent completed — completed PI provider intent with provider payment/transaction evidence
13. Pi payment intent refunded — refunded PI provider intent with provider payment/transaction evidence

The helper validates event/aggregate pairs and uses deterministic event/aggregate/
recipient idempotency keys. Transition-specific aggregate IDs include a transaction
identity where a domain row can be reactivated, preventing a later legitimate
transition from being suppressed by an earlier event's idempotency key. Trigger payloads contain identifiers and proof metadata,
not financial amounts. GHC and PI remain separate. The event consumer remains
informational and cannot mutate a wallet, ledger, payment or entitlement.

## Authority and edge-case notes

- Invitation actor/recipient are taken from the canonical invitation row.
- Message recipients are enumerated from active conversation members, excluding sender; a message inserted in a draft/sending state emits only when it first transitions into sent/delivered/read.
- Group invitation events are emitted only when a group member is inserted or reactivated, not for unrelated member-row updates.
- Wallet transfer notifications are restricted to wallet transfer source events; unrelated ledger credits such as curation/seller proceeds are not labelled as personal transfers.
- Reward notifications require a posted earned ledger row whose source or claim metadata identifies a claim; ordinary reward earnings are not automatically labelled as claims.
- Group invitation actor falls back to the explicit `system:chat` principal unless a
  trusted transaction-local `gh.actor_user_id` is set. The conversation creator is not
  falsely represented as the inviter.
- Community approval/removal/leave RPCs propagate the authenticated actor with a
  transaction-local `gh.actor_user_id`; other trusted direct writes fall back to
  `system:community` rather than inventing a moderator.
- Membership events are emitted only when payment evidence can be verified: completed
  same-user PI intent with provider payment/tx ID, committed same-user GHC
  `PREMIUM_PURCHASE` ledger row, or an explicitly comp/admin-sourced entitlement.
  Unknown membership sources and mismatched PI-intent owners are skipped.
- Daily claims in `pending` status do not emit a completed reward event. The event is
  emitted only when a claim/reward ledger row is `posted`.
- Message expiry sweeps are not treated as user recalls.
- Source coverage boundary: no canonical database RPC that writes GHC transfer reversal rows with the guarded `WALLET_REVERSAL` / `WALLET_TRANSFER_REVERSAL` source events was found in the current source. The reversal trigger is installed and will atomically emit when such a canonical ledger row is written, but RUN655 does not invent a new financial reversal operation. Its fixture uses a representative reversal ledger insert; that is not proof of a live reversal workflow.
- Source coverage boundary: the group-invitation trigger is attached to the canonical `gh_conversation_members` table, but `gh_messaging_group_create_from_dm` is defined in `supabase/proposals/20261118_phase4_identity_group_contact.sql`, not the canonical migration directory. The trigger will fire for its member inserts if that RPC is deployed; RUN655 does not promote that proposal.
- The trigger set is additive. The migration also extends the `gh_social_notifications` type constraint and `gh_social_notification_create` allowlist for `community_invite` and `community_join`; its insert uses `ON CONFLICT` to make concurrent duplicate notification writes converge on one row. Existing API-side best-effort notification bridges remain in place for compatibility.
  The outbox consumer reuses the legacy dedupe keys for invitation and group-invite
  social notifications so those two paths converge on one social-notification row.
  Separate legacy inbox/economy notification channels remain and require UI-level
  duplicate-presentation review before production activation.

## Test assets added

- `supabase/tests/run655_atomic_outbox_acceptance.sql`: disposable-database fixture
  covering all 13 event types, enqueue idempotency, rollback, lease-expiry recovery,
  retry, dead-letter replay and acknowledgement. It rolls back fixture rows.
- `scripts/test-run655-outbox-concurrency.sh`,
  `supabase/tests/run655_pgbench_enqueue_concurrently.sql` and
  `supabase/tests/run655_pgbench_claim_concurrently.sql`: 8-client PostgreSQL/pgbench
  harness. It performs 64 concurrent identical enqueue attempts and 64 concurrent duplicate social-notification
  RPC calls, each requiring one stable ID, then 8 concurrent workers claim 500 events
  with zero duplicate leases.
  It requires two explicit disposable-database confirmation variables and cleans up
  its test schema and outbox fixtures after success.
- `scripts/check-run655-atomic-domain-outbox-producers.mjs`: static producer/consumer
  contract checks, wired into prebuild checks, pretypecheck and static verification.

## Validation actually performed in this source session

- RUN654 archive ZIP integrity: passed before extraction.
- RUN655 producer/consumer and test-harness static checks: 48/48 passed; see `docs/RUN655-VALIDATION-REPORT.md`.
- Full Node dependency-backed typecheck/build/lint: not run (dependencies absent and
  runtime here is Node 22.16.0 while project requires Node 24.15.x).
- PostgreSQL migration execution and the disposable SQL acceptance were not run; this
  source environment has no local PostgreSQL server, `psql` or `pgbench`.
- The 8-client enqueue/claim concurrency harness, rollback test, retry, dead-letter
  replay and worker recovery are supplied but are not reported as passed until run
  against a disposable PostgreSQL database with migrations through RUN655 installed.
- TypeScript `transpileModule` syntax diagnostics: 0 for the social outbox consumer, both worker routes and release metadata.
- Shell syntax check for the pgbench runner and Node syntax check for the RUN655 static checker: passed.
- Targeted regression suite: 349 checks passed across RUN647–RUN655, including 52 runtime workflow tests; additional Community regression checks RUN644/RUN616/RUN429 passed 59/59.
- Supabase Testnet was not changed. No migration was applied, no GitHub push and no
  Vercel deployment occurred.

## Required gate before enabling

1. Apply all migrations through RUN655 to a disposable PostgreSQL/Supabase database.
2. Run `supabase/tests/run655_atomic_outbox_acceptance.sql`.
3. Set `RUN655_TEST_DATABASE_URL`, `RUN655_DISPOSABLE_CONFIRM=YES` and
   `RUN655_TEST_DISPOSABLE_DB=YES` for that throwaway DB, then run
   `scripts/test-run655-outbox-concurrency.sh`.
4. Inspect notification rows for duplicate user-visible notices from the legacy
   notification bridges and new social outbox consumer.
5. Review trigger actor context, SECURITY DEFINER ownership/search_path, grants and
   migration history before any Testnet application.

Do not apply RUN655 to Testnet or production until these gates pass and the user
explicitly authorizes the migration.
