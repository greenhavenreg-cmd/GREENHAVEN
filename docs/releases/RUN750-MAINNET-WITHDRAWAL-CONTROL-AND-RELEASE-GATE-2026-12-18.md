# RUN750 — Mainnet withdrawal control and release-gate hardening

Date: 2026-12-18

- Mainnet withdrawal PIN status reads return a disabled response before PIN storage access.
- Mainnet withdrawal PIN creation, verification and change requests are rejected before PIN-store operations.
- Mainnet PIN-recovery status, setup and reset are disabled before recovery storage/RPC access.
- The RUN749 Mainnet withdrawal checker covers the PIN and recovery routes.
- The checker and its wiring regression test are registered in `prebuild:checks`, `verify:static` and `audit:mainnet-release`.
- Documentation hygiene explicitly classifies these current release records.

The focused Mainnet withdrawal-disabled suite passes 16/16. Project truth passes 11/11 and the migration source manifest passes 299/299. The full static suite, supported Node 24.15.0 build/typecheck/lint, Testnet acceptance and Pi Browser/device acceptance remain outstanding. Mainnet migration release remains held; no migrations were applied and no production deployment was performed.
