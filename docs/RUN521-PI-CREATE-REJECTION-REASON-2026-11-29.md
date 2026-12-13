# RUN521 — Name Pi's reason when payment creation is rejected (2026-11-29)

## Problem
A Testnet withdrawal returned `PI_CREATE_PAYMENT_ERR_BAD_REQUEST`. RUN519/RUN520 handled it correctly (no payment existed, the Pi was refunded at once), but the reference only carried the HTTP library's generic 4xx code, so the cause of Pi's 400 could not be told apart.

## Change
* `piA2uErrorProviderReason` reads the short machine reason from the error's `response.data` (`error` or `code`) through the existing `safeProviderCode` filter (upper-cased token, at most 64 characters). Free-text messages, memo, uid and other body content are never kept.
* `piA2uErrorDiagnostic` now yields `PI_<STAGE>_HTTP_<status>_<REASON>` when Pi supplied a reason, and is unchanged otherwise.
* Recovery rules, refund behaviour, SQL and ledger logic are unchanged. No migration.

## Operator
Retry a Testnet withdrawal on Preview. The sheet reference and the Vercel log line "provider execution did not reach verified settlement" now show Pi's reason (for example a user, wallet or balance problem).
