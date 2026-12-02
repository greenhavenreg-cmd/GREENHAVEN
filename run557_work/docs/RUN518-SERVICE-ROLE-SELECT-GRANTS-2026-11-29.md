# RUN518 — Restore service_role SELECT on directly-read tables (2026-11-29)

## Problem
On Testnet, routes such as `/api/economy/notifications/unread-count`, `/api/payments/intents`, `/api/economy/rewards/claim-matured`, the wallet routes and system announcements returned 503. Supabase Postgres logs showed `permission denied for table ghc_economy_events` (and `ghc_payment_intents`, `ghc_transactions`, `gh_system_announcements`) with the hint to grant SELECT to `service_role`. The routes swallow the Supabase status, so Vercel only showed an opaque 503.

An audit with `has_table_privilege('service_role', ..., 'SELECT')` listed 97 public tables without service_role SELECT: every table that relied on Supabase default privileges rather than an explicit grant (RUN384/390/406/407 repaired others one table at a time). No repo migration revokes these privileges, so the loss happened outside the repo; the original cause is not established.

## Change
`20261129100001_run518_service_role_select_grants.sql` grants SELECT to `service_role` on the 27 of those tables that application code queries directly over REST (text scan of `app/` and `lib/`; a table whose name is built dynamically could be missed). It checks every table exists first and verifies the privilege afterwards. The remaining ~70 tables are reached through SECURITY DEFINER functions and deliberately stay without direct access.

## Not changed
SELECT only, `service_role` only. No `anon`/`authenticated`/`PUBLIC` change, no RLS change, no data change, no write privileges. If the application writes to one of these tables over REST, that write will still be denied and needs its own review.

## Operator
The operator applied the same GRANT manually on Testnet on 2026-11-29; this migration records it and is idempotent. Not verified by the author. Postflight, expecting zero rows for the 27 tables:

```sql
select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind in ('r','p')
  and not has_table_privilege('service_role', c.oid, 'SELECT') order by 1;
```

## Open
`gh_discovery_candidates` returns 404 (function not present in the live catalog; no source in the repo — see RUN510). It is not fixed by this change.
