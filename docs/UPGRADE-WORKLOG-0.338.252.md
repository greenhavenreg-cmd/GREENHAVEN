# Upgrade worklog — 0.338.252 RUN640

RUN640 adds server-hydrated, durable per-conversation read-receipt and quick-reaction preferences, accessible controls in conversation information, and rollback when preference writes fail. The selected quick reaction now leads the active message action sheet. See `docs/RUN640-MESSAGING-PREFERENCES-2026-12-07.md`.

This is a source-only candidate. No database migration was added or applied, no provider was mutated, and production acceptance remains open.
