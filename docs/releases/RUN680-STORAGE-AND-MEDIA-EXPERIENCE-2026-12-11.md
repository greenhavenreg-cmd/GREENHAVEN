# RUN680 — Storage and whole-project media experience (11 December 2026)

## Scope

Improve secure media upload, download, playback and attachment interactions across GreenHaven while preserving the existing private `gh-media` storage architecture and server-authorized media facade.

## Implemented source changes

- Signed direct uploads now use browser upload progress events and report percentage progress to existing upload surfaces.
- Signed Storage uploads explicitly disable credentialed cross-origin requests, retain cancellation handling, and preserve the active-account identity fence before and after transfer.
- The legacy media pipeline delegates to the canonical durable uploader rather than rejecting all media above the old 4 MiB proxy ceiling.
- Downloads support image, video, audio and PDF/file attachments, infer safe file extensions from MIME types, and reuse one fetched blob for share/save.
- Sharing a private media item uses the stable GreenHaven facade URL instead of distributing a short-lived signed Storage bearer URL.
- Messaging exposes audio playback and explicit voice/file download actions; comment attachment cards expose download actions across supported media types.
- Shared attachment cards receive subtle colour, hover/focus feedback and reduced-motion-safe animation.
- Added RUN680 static contract coverage and registered it in prebuild and static verification.

## Live Storage audit

Read-only Supabase catalog checks on 2026-12-11:

- Testnet project `jhlsjnmfpakvibuuoygx`: `gh-media` exists, is private, has a 52,428,800-byte ceiling, and matches the exact 16-MIME allowlist in source.
- Mainnet project `zvxymzwahfafeuyxvpzz`: `storage.buckets` returned no rows. Mainnet media metadata tables `gh_media_assets`, `gh_media_upload_sessions`, and `gh_post_media` have RLS enabled.
- Neither project returned broad `storage.objects` policies. This matches the server-mediated service-role access design; do not add broad client policies or make the media bucket public.

The Mainnet bucket is a release blocker until the existing `scripts/audit-supabase-storage.mjs --provision` operator procedure creates and reads back the canonical private bucket using Mainnet-only server credentials. No SQL migration was created or applied by RUN680.

## Verification completed in this work session

- RUN680 media/storage experience contract: 11/11.
- Phase D Storage contract: 17/17.
- Media API hardening: 27/27.
- RUN623 media-send retry contract: 11/11.
- Social story/profile media UX: 13/13.

These are focused source-level checks. A dependency-backed Node.js 24.15.0 typecheck, lint, production build, live media transfer test and two-account Pi Browser acceptance remain required before production acceptance.

## Safety boundary

No Supabase migration was applied, no Storage bucket was made public, no broad Storage RLS policy was added, no financial control was changed, and no Mainnet deployment or production promotion was performed.
