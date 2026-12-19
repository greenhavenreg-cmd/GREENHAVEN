# RUN752 — Messaging and Marketplace user-facing error improvements

**Date:** 2026-12-19  
**Source:** GreenHaven RUN751 uploaded project archive  
**Status:** Local source candidate; not deployed

## Scope

RUN752 improves the language shown when messaging and marketplace actions fail. It preserves existing authentication, friendship/connection, recipient privacy, message-request, community membership, block/report, rate-limit, media validation, and server authorization controls. It does not make messaging unrestricted.

## Changes

- Added consistent user-facing messages for message send/delivery failures, unavailable conversations, recipient restrictions, pending/required message requests, media upload failures, unsupported formats, and oversized attachments.
- Replaced a misleading `FORBIDDEN` fallback used for an unconfirmed direct-message send with a delivery-specific message.
- Normalized group creation, profile sharing, older-message loading, and message-search errors before showing them to users.
- Routed marketplace saved-listing and listing-publish failure feedback through the existing safe-toast boundary, reducing the risk of exposing raw API or infrastructure details.
- Added a deterministic RUN752 contract checker to both static verification and prebuild checks.

## User-facing examples

- “Your message wasn't sent. Check your connection and try again.”
- “This person's privacy settings don't allow messages from your account.”
- “Messaging isn't available with this account.”
- “We couldn't upload that file. Check your connection and try again.”
- “Marketplace is temporarily unavailable. Your listing was not published. Please try again.”

## Safety and release boundaries

- Existing messaging restrictions and server-side authorization remain in force.
- Mainnet withdrawals remain disabled and fail-closed.
- No Supabase migrations were applied.
- No GitHub push, merge, Vercel environment mutation, or deployment was performed as part of this local archive update.
- Full Node 24.15.0 dependency-backed typecheck/build and real two-account messaging acceptance remain release gates.

## Verification

The RUN752 checker validates the new message mappings, safe error handling, frontend usage, and release-gate wiring. Its pass result is recorded in the packaging summary after local execution.
