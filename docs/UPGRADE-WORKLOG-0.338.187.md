# RUN534 upgrade worklog — 0.338.187

Date: 30 November 2026
Parent source candidate: RUN533 (`0.338.186`), ultimately derived from user-designated RUN529.

1. Audited curation client, server route, atomic curation RPC, direct reward function, Daily-Claim-only issuance guard, redistribution RPC, reward read path, analytics dashboard, post action tray and release checks.
2. Read-only Supabase Testnet audit confirmed migrations for curation pipeline, reward lock and balance-funded redistribution are recorded. Live direct reward function returns `GHC_ISSUANCE_POLICY_LOCKED`.
3. Read-only aggregate counts: 2 curation votes; 2 curation activity events; 0 curation reward claims; 0 curation reward ledger rows; 0 curation redistribution ledger rows.
4. Identified a material wallet-consent gap: when the server redistribution flag is enabled, an upvote could automatically debit the voter and credit the post author without a separate explicit spend confirmation.
5. Added bounded boolean `contributeGhc` consent to the curation API. Missing/false consent never calls the redistribution RPC. Direct curation credit remains locked.
6. Added an optional opt-in disclosure in the curation tray showing the exact weight-scaled contribution amount and stating that it is deducted from available GHC only if the upvote is accepted.
7. Kept amount, balance, user identity, eligibility and transaction settlement server-authoritative; no client amount or balance is accepted.
8. Added accurate response metadata distinguishing issuance policy, server feature flag, explicit consent and actual contribution attempt/result.
9. Curation tray now dismisses on outside tap, Escape and before like/comment/save/share actions. Removed translate-based entrance animation in favour of a short fade.
10. Updated release identity, package/lock versions, README, project truth, build context, source-of-truth, manifest and documentation hygiene allowlist.

Verification is source-only verification scope in this workspace; runtime TypeScript/build and browser acceptance remain outstanding.

Checks: RUN534 12/12; RUN473 PASS; post-curation dashboard 12/12; post-curation production contract 12/12; Phase 27 curation UX 12/12. Full `npm run verify:static` passed.

No SQL migration or live database mutation was made. No GHC was credited, debited or transferred. Vercel environment inspection was blocked by a team-scope authorization error; no feature flag was changed. No Git push or deployment. Full Node 24.15.0 build, TypeScript and lint remain outstanding. Production remains NOT APPROVED.
