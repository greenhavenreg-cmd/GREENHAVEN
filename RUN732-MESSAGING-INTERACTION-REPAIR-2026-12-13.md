# RUN732 — Messaging Profile Interaction Repair

## Confirmed production-like Testnet symptom

On 2026-12-13, the Testnet Supabase logs recorded two `POST /rest/v1/gh_conversations` failures with HTTP 403 / PostgreSQL SQLSTATE `42501`. PostgreSQL explicitly reported `permission denied for table gh_conversations` and identified missing `INSERT, UPDATE` privileges for `service_role`.

The profile Message action reaches `createDirectConversation()` in `lib/server/messaging/message-store.ts`. It performs an `INSERT ... ON CONFLICT DO UPDATE` against `gh_conversations`, so the missing table privileges prevent creation before the conversation members can be enrolled.

## Root cause

- The durable messaging migration enables RLS and installs deny-all policies for direct client access.
- RUN384 grants the server role `SELECT, INSERT, UPDATE` on `gh_conversation_members`.
- RUN518 restores `SELECT` on `gh_conversations` and `gh_messages`, but deliberately grants no write privileges.
- The server implementation nevertheless writes `gh_conversations` and inserts `gh_messages` through PostgREST.
- Testnet therefore rejects conversation creation; the generic UI toast hides the database permission error.

## Candidate repair

`supabase/migrations/20261213170000_run732_messaging_server_write_acl.sql` grants only:

- `INSERT, UPDATE` on `gh_conversations` to `service_role` (required for the existing upsert and activity metadata update).
- `INSERT` on `gh_messages` to `service_role` (required for durable message send).

The migration verifies both tables exist and RLS is enabled before granting. It then asserts the required server privileges and fails if `anon` or `authenticated` gain direct write privileges. It does not change data, policies, identity, wallet, ledger, payout, or payment state.

## Verification status

- Source/log root cause: confirmed.
- Candidate ACL migration: authored; not applied to either database.
- Static source contract: checked with `scripts/check-run732-messaging-write-acl.mjs`.
- Full Node 24 build/typecheck/prebuild: pending.
- Testnet post-migration functional verification: pending operator approval and migration application.
- Mainnet: untouched; no deployment or migration authorized.
