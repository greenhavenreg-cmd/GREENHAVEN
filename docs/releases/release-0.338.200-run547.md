# Release candidate 0.338.200 — RUN547

**Title:** Discovery & Community Second-Pass Production Hardening  
**Date:** 1 December 2026  
**Parent:** RUN546 (`0.338.199`)

RUN547 tightens multi-object Discovery privacy and data integrity, validates Event dates, removes hidden/deleted activities, bounds and validates service listings, expands object-aware search, and protects social actions against duplicate in-flight mutations. It strengthens Community directory cancellation, response validation, privacy normalization, single-flight joining, invitation/platform lifecycle handling, bounded caches, poll last-good snapshots and member-directory data normalization. It also restores the missing credential-free root `.env.example` required by existing build gates.

Focused verification: RUN547 52/52; RUN546 40/40; RUN542 14/14; RUN543 26/26; RUN544 37/37; RUN545 37/37; RUN468 passed; RUN449 6/6; RUN541 18/18; RUN451 5/5; RUN314 15/15. Full static verification is being re-run after synchronizing release pointers. Supported Node 24 typecheck, lint and Next.js build remain outstanding.

No SQL migration, remote Supabase mutation, Git push, Vercel deployment or secret change was performed. RUN529 remains the accepted source of truth. Production remains **NOT APPROVED**.
