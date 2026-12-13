# Upgrade worklog — 0.338.218 / RUN565

Parent: RUN564 (`0.338.217`). RUN547 remains the accepted source of truth.

Performed a second-pass notification-system audit spanning the bell, unified/social/economy/announcement stores, authenticated read APIs, mark-all, pagination/cursors, subscription registration, capability reporting and service-worker behaviour. Confirmed and fixed the incomplete economy mark-all path by routing to the existing server-side all-unread operation. Added user-scoped read throttles, stricter social/announcement request validation, paired cursor validation, bounded economy keyset pagination and paged announcement mark-all with a fail-closed ceiling. Preserved pre-existing browser subscriptions when a server upsert fails. Corrected subscription-management capability reporting without enabling the remote sender. Hardened legacy service-worker cache cleanup and notification-click client URL handling.

No SQL schema changes or migrations. Remote Web Push remains disabled. No remote deployment, Git push, Supabase mutation, migration application or secret change.

Research references used: web.dev Push Notifications Overview and W3C Push API lifecycle guidance; OWASP Multi-Tenant Security Cheat Sheet and API Rate Limiting/Resource Consumption testing guidance; NIST SP 800-228 (2025) API protection guidance. These informed endpoint lifecycle, authorization, throttling and bounded-list decisions; they do not prove this project's remote sender is operational.

The local environment is Node 22.16.0, below the required Node 24.15.0, and dependencies are not installed. Full dependency-backed typecheck, lint, production build and browser/device acceptance remain outstanding. Production remains NOT APPROVED.

## Coordinated implementation steps

1. Opened the RUN564 archive as the exact working parent and preserved RUN547 as the accepted baseline.
2. Traced the bell's four source reads and verified how mark-all writes are coordinated.
3. Confirmed the economy mark-all endpoint already performs an all-unread server-side update, then replaced the incomplete visible-ID fan-out with that endpoint.
4. Audited read/list throttling and added consistent user-scoped GET throttles for unified, social, economy and announcement sources.
5. Tightened social and announcement mutation JSON and ID validation without adding client notification-creation authority.
6. Added strict paired cursor validation to unified/economy routes and bounded timestamp validation to the social route.
7. Added deterministic economy timestamp+ID keyset query support while retaining the existing default list contract.
8. Reworked announcement mark-all to page active announcements and perform bounded read-upsert batches with a fail-closed ceiling.
9. Preserved pre-existing browser push subscriptions after a failed persistence attempt and corrected delivery capability metadata without enabling the sender, and used the exact canonical unified unread count to prevent page-cap badge undercounts.
10. Hardened service-worker cache-generation cleanup and notification-click handling, then added the RUN565 source contract and updated regression gates.

Verification was performed at **source-only verification scope**. The available Node runtime is below the project's required Node.js 24.15.0 and dependencies are not installed; therefore full semantic typecheck, lint and production build are not claimed.
