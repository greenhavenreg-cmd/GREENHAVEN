# RUN749 — Mainnet withdrawals disabled

Date: 2026-12-18

Mainnet PI earnings withdrawal request creation, PI A2U execution, legacy GHC-to-Pi requests, and operator settlement are disabled. Mainnet withdrawable-balance reads return a disabled response before earnings-ledger or wallet-authorization access. Withdrawal controls and withdrawal PIN setup are hidden from the Mainnet wallet and earnings dashboard.

The six explicit Mainnet release-contract switches are false: PI earnings withdrawals, GHC-to-Pi withdrawals, request creation, execution, operator settlement and outgoing A2U.

Source-level checks: 16/16 passed in the RUN750 follow-up. This record does not authorize production deployment or financial execution.
