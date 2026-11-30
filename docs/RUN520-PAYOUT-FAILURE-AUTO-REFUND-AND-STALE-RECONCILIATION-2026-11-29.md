# RUN520 — Immediate refund on failed payouts, no indefinite hangs, matured rewards swept (2026-11-29)

## Problems
1. A withdrawal that failed before Pi created a payment stayed `reserved`; the user's Pi stayed locked until a manual release.
2. A request left `processing`/`uncertain` by a network error or crash (RUN519 only covers definite Pi rejections) was held forever by the 24h reaper, which only releases never-started requests.
3. Matured (48h) daily-claim GHC holds were settled only when the user opened the wallet and called `claim-matured`. That route was also failing on Testnet because `service_role` lacked SELECT on `ghc_transactions` (fixed by RUN518), so rewards stayed pending past 48h.

## Change
* `20261129120001_run520_payout_failure_auto_refund.sql` (**REVIEW_REQUIRED, operator-applied, service_role only**)
  * `gh_pi_earnings_payout_release_failed_unstarted`: releases a request that RUN516 returned to `reserved` (attempt 0, no provider id/txid/receipt, no lease) through the shared idempotent `gh_earnings_release_reserve`.
  * `gh_pi_earnings_payout_auto_resolve_stale`: releases `processing`/`uncertain` (or reserved-after-attempt) requests with **no provider payment id, txid, receipt or verification and no live lease** after 6h (minimum 2h). Safe because the only code that submits a payment binds a provider payment id first, so no funds can have moved. Dry run by default. Requests that DO have a provider payment id are returned for an authoritative Pi check and are never released by SQL.
* Execute route: a failure before Pi created anything (or a definite Pi 4xx at create, RUN519) now refunds immediately and answers `reservationReleased:true`. Failures at or after a possible provider effect stay `uncertain` exactly as before. If the new SQL is not applied yet the request simply stays `reserved` as in RUN516.
* Withdraw sheet: tells the user the Pi was returned and a new withdrawal is needed; explains `USER_NOT_FOUND`.
* Daily maintenance route (`/api/economy/maintenance/release-stale-holds`, existing cron): also runs the stale payout resolver (provider-evidenced requests: released only if Pi confirms cancelled with no transaction, otherwise queued for operator review) and settles matured daily-claim holds through `ghc_claim_pending` (which re-enforces the 48h lock, review flag and idempotency).
* "Check for releasable requests" first resolves the caller's own stale requests.

## Not changed / limits
* A request with a provider payment id, a transaction, or an unresolved Pi state is never released without Pi's authoritative confirmation.
* No new cron entries were added (Vercel Hobby allows two daily crons). The existing cron runs daily, so the worst case for a stale request is the 6h threshold plus up to one cron interval, and users can trigger their own resolution at any time with the release button. For a tighter bound run the same route hourly (Vercel Pro) or call `gh_pi_earnings_payout_auto_resolve_stale(null,6,false,100)` from Supabase pg_cron.
* GHC withdrawals already leave `requested/under_review/approved` through the 24h reaper; payments to GreenHaven (`ghc_payment_intents`) are not changed here.

## Operator
1. Apply the migration. Dry run first: `select public.gh_pi_earnings_payout_auto_resolve_stale(null,6,true,100);`
2. Confirm `CRON_SECRET` (16+ characters) is set in Vercel, otherwise the maintenance route answers 503.
3. Dry run the route: `GET /api/economy/maintenance/release-stale-holds?dryRun=1` with `Authorization: Bearer <CRON_SECRET>`.
