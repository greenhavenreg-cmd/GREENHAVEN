# Upgrade worklog — 0.338.253 / RUN641

- Added a review-required SQL migration for durable scheduled messages, worker leases, retry/dead-letter state, conversation expiry policies and bounded expiry redaction.
- Added authenticated schedule list/create/cancel and expiry get/set routes.
- Added a secret-protected internal worker that reuses canonical message persistence and current authorization/privacy checks at delivery time.
- Added composer scheduling UI and conversation-level expiry controls.
- Added RUN641 static contract checks and a post-migration SQL ACL/RLS acceptance script.
- Documented the remaining group-call SFU and E2EE key-management architecture without claiming incomplete features are active.
- Updated release metadata, current project truth and migration inventory.

Validation boundaries: no migration application, no worker scheduler setup, no production build/typecheck (runtime/dependencies unavailable), no actual multi-account or browser/device E2E, no GitHub push and no Vercel deployment.
