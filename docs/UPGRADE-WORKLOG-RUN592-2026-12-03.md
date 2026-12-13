# RUN592 worklog — Phase 6 closeout and Phase 7 start

Date: 2026-12-03  
Source: RUN591 (`0.338.224`)  
Candidate: RUN592 (`0.338.224`)

## Work performed

- Reopened and integrity-checked the user-uploaded RUN591 ZIP; extracted the exact source archive as the RUN592 working baseline.
- Completed a source-level Phase 6 audit across inbox/conversation APIs, message persistence/receipts, offline flush, attachment policy, presence, calls, notifications, community chat and Marketplace order conversations.
- Added `lib/calls/signal-policy.mjs` and its TypeScript declaration. Call signaling now validates exact SDP offer/answer envelopes, matching signal types, bounded SDP, ICE candidate key allowlists, bounded strings and safe line-index ranges before RPC persistence. Only normalized validated payloads reach the database RPC.
- Added 12 runtime cases in `scripts/test-run592-call-signal-policy.mjs`; all passed.
- Started Phase 7 by hardening `app/api/social/search/route.ts`: durable fail-closed rate limiting replaces process-local rate limiting; unavailable database now returns 503 rather than suggesting local discovery fallback; any requested category source failure returns an explicit 503 rather than a partial/empty success; authenticated responses use private no-store headers.
- Traced Phase 7 people discovery, matching signals/inbox, ranking features, domain adapters and primary UI screens.
- Added Phase 6 closeout and Phase 7 start documentation, plus a 21-point integrated source gate registered in `verify:static` and `prebuild:checks`.
- Added `npm run audit:run592` for focused verification.

## Verification

- Call signaling payload policy runtime tests: 12/12 PASS.
- RUN592 Phase 6 closeout / Phase 7 start source gate: 21/21 PASS.
- `npm run audit:run592`: PASS; RUN591 Phase 5/6 gate 30/30, RUN592 Phase 6/7 gate 21/21, signaling runtime 12/12, messaging production 37/37, inbox outage integrity 7/7, direct-call controls/accessibility 5/5, notification production 130/130, notification second-pass 90/90, notification delivery/history 114/114 and activation readiness 15/15.
- `npm run verify:static`: PASS (exit 0), including the newly registered RUN592 gate. Log: `/mnt/data/run592-verify-static-final.log`.
- `npm run check:jsx`: PASS, 1,225 files. Documentation hygiene: PASS.
- `node scripts/run-prebuild-checks.mjs --dry-run`: 554 checks discovered; dry-run only. Log: `/mnt/data/run592-prebuild-dry-run.log`.
- Supported Node 24 build/typecheck/lint and browser/device/two-account/DB operational acceptance remain outstanding. Runtime is Node 22.16.0 and project requirement remains `^24.15.0`; node_modules are absent.

## Release and safety

RUN547 (`0.338.200`) remains the accepted baseline. RUN592 (`0.338.224`) is review-only and is not production-certified or approved as its replacement. No production migration, Supabase mutation, remote push activation, scheduler activation, TURN secret change, provider call, GitHub push or Vercel deployment was performed.
