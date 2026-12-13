# RUN630 — Phase B cloud drafts and research report history

## Delivered

- Authenticated, owner-scoped creator cloud draft list/save/delete API.
- Draft snapshots preserve supported text, durable media URLs, visibility, community metadata, hashtags and mentions. Each payload is bounded and sanitized.
- Creator Studio can sync device drafts to the cloud, restore a cloud copy to the current device, and delete a cloud copy without deleting the device copy.
- Device drafts remain available if cloud storage is unavailable. Unowned legacy drafts are still not imported.
- Advanced Research Pro cross-tab exports now write metadata-only audit history into the existing research audit stream. The record contains report type, coverage, as-of time, bounded response-row count, disclosure threshold and question count; it never stores answers, CSV cells or respondent identifiers.
- Research workspace activity now renders the safe metadata for report-export events.

## Database proposal / operational gates

`docs/database-proposals/RUN630_CREATOR_CLOUD_DRAFTS.sql` is a proposal only. It creates an RLS-enabled table, denies direct anon/authenticated access, grants server service-role access, enforces owner/draft uniqueness, bounds JSON payload size and indexes owner chronology. It is not in the canonical migration directory and was not applied.

Until that proposal is reviewed and applied to Testnet, cloud draft UI reports storage unavailable and device drafts remain local. Do not mark cloud sync operational before a real two-account isolation test and a successful Testnet round-trip.

The report-history enhancement reuses the existing `gh_research_audit_events` table and therefore introduces no new table. Report download fails closed if its audit event cannot be persisted.

## Verification scope

Static contract checks cover authentication, owner filters, rate limits, payload bounds, durable media filtering, service-role-only table access, device-copy preservation, and metadata-only report history. Full Next.js build, TypeScript project check, live Supabase round-trip, multi-account isolation and browser acceptance remain pending the Node 24.15+ project runtime and Testnet migration approval.
