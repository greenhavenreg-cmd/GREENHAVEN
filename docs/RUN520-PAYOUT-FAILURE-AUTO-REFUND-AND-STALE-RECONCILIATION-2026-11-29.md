> **RUN570 safety correction (2026-12-03):** The original stale-release assumption documented below was unsafe. Pi `createPayment` occurs before the provider payment ID is persisted, so a real provider payment can exist while the database ID is still null. Do not rely on an older RUN520 copy that releases attempted no-ID requests. The corrected source contract is documented in `docs/RUN570-PI-PAYOUT-AMBIGUOUS-RECOVERY-REPAIR-2026-12-03.md`; only never-started, zero-attempt requests may be auto-released, while attempted requests without a bound provider ID require operator/provider reconciliation.

# RUN520 — Immediate refund on failed payouts, no indefinite hangs, matured rewards swept (2026-11-29)

## Problems
1. A withdrawal that failed before Pi created a payment stayed `reserved`; the user's Pi stayed locked until a manual release.
2. A request left `processing`/`uncertain` by a network error or crash (RUN519 only covers definite Pi rejections) was held forever by the 24h reaper, which only releases never-started requests.
3. Matured (48h) daily-claim GHC holds were settled only when the user opened the wallet and called `claim-matured`. That route was also failing on Testnet because `service_role` lacked SELECT on `ghc_transactions` (fixed by RUN518), so rewards stayed pending past 48h.

## Change
* `20261129120001_run520_payout_failure_auto_refund.sql` (**REVIEW_REQUIRED, operator-applied, service_role only**)
  * `gh_pi_earnings_payout_release_failed_unstarted`: releases a request that RUN516 returned to `reserved` (attempt 0, no provider id/txid/receipt, no lease) through the shared idempotent `gh_earnings_release_reserve`.
  * `gh_pi_earnings_payout_auto_resolve_stale` (corrected by RUN570): auto-releases only never-started `reserved` requests with zero execution attempts, no provider evidence, no execution start/lease and no active shared A2U lane. Stale `processing`/`uncertain` requests (or reserved-after-attempt) without a durable provider ID are returned as `needsOperatorReview` and never auto-released. Requests that DO have a provider payment ID are returned for an authoritative Pi check and are never released by this SQL resolver.
* Execute route: a failure before Pi could have created anything (or a definite Pi 4xx at create, RUN519) may refund immediately through the attempt-0-only path. Failures at or after a possible provider effect stay `uncertain`. RUN570 retries the same idempotent provider-ID bind once after a lost response; a still-unbound attempted request remains reserved/uncertain for operator/provider reconciliation.
* Withdraw sheet: tells the user the Pi was returned and a new withdrawal is needed; explains `USER_NOT_FOUND`.
* Daily maintenance route (`/api/economy/maintenance/release-stale-holds`, existing cron): runs the stale payout resolver; attempted no-provider-ID requests are queued for operator/provider review, provider-evidenced requests are released only if Pi confirms cancellation with no transaction and otherwise queued for review. It also settles matured daily-claim holds through `ghc_claim_pending` (which re-enforces the 48h lock, review flag and idempotency).
* "Check for releasable requests" first resolves the caller's own stale requests.

## Not changed / limits
* A request with a provider payment id, a transaction, or an unresolved Pi state is never released without Pi's authoritative confirmation.
* No new cron entries were added (Vercel Hobby allows two daily crons). The existing cron runs daily, so the worst case for a stale request is the 6h threshold plus up to one cron interval, and users can trigger their own resolution at any time with the release button. For a tighter bound run the same route hourly (Vercel Pro) or call `gh_pi_earnings_payout_auto_resolve_stale(null,6,false,100)` from Supabase pg_cron.
* GHC withdrawals already leave `requested/under_review/approved` through the 24h reaper; payments to GreenHaven (`ghc_payment_intents`) are not changed here.

## Operator
1. Review and apply only the corrected RUN520 SQL from the current source candidate. RUN570's safety correction is mandatory; do not apply an older uncorrected copy. Dry run first: `select public.gh_pi_earnings_payout_auto_resolve_stale(null,6,true,100);` Inspect `needsOperatorReview` separately from `released` and `needsProviderCheck`.
2. Confirm `CRON_SECRET` (16+ characters) is set in Vercel, otherwise the maintenance route answers 503.
3. Dry run the route: `GET /api/economy/maintenance/release-stale-holds?dryRun=1` with `Authorization: Bearer <CRON_SECRET>`.
