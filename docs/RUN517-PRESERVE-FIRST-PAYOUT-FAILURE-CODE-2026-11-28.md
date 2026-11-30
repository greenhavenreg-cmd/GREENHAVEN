# RUN517 — Preserve the first payout failure code (2026-11-28)

Each retry of an already-locked (`uncertain`) payout request re-entered `gh_pi_earnings_payout_end_execution` with the generic lock code and overwrote `failure_code`, so the stage that actually failed (for example `PI_CREATE_PAYMENT_*`) was lost; request 507217cc showed `execution_attempts = 4` and only the lock code.

`20261128150001_run517_preserve_first_payout_failure_code.sql` keeps an existing specific code when the incoming code is the generic lock code. Everything else in the function is unchanged. Operator-applied; service_role only.
