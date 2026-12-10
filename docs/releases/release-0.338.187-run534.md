# Release candidate 0.338.187 — RUN534

**Parent:** RUN533 (`0.338.186`).
**Scope:** Curation reward policy clarity, explicit GHC contribution consent, curation panel dismissal and transition.

The connected Testnet was inspected read-only. `ghc_curation_reward_credit` is intentionally locked by the Daily-Claim-only issuance policy. Curation redistribution is a balance-funded transfer, not issuance. RUN534 now requires explicit per-vote consent before the server attempts that transfer; the UI discloses the exact percentage-scaled amount to be deducted from available GHC. The server remains authoritative for feature enablement, identity, vote, eligibility, spendable balance, transfer amount and atomic ledger entries.

Curation tray dismissal now handles outside pointer interaction, Escape and switching to like/comment/save/share. The entrance is fade-only.

**Verification:** RUN534 contract 12/12; RUN473 curation audit PASS; post-curation dashboard 12/12; production curation contract 12/12; Phase 27 curation UX 12/12. Full `npm run verify:static` passed. Node.js 22.16.0 is available here; full Node 24.15.0 TypeScript/lint/Next.js build remains outstanding.

No migration, database mutation, GHC movement, environment-variable change, Git push or Vercel deployment occurred. Production remains NOT APPROVED.
