# GreenHaven / GH-CONNECT

**Current source version:** `0.338.269`  
**Candidate:** MAINNET-CANDIDATE-2026-12-10 (based on RUN669)  
**Accepted user baseline:** RUN547 (`0.338.200`)  
**Production domain:** `https://greenhaven-chi.vercel.app`  
**Production status:** **NOT APPROVED** — Mainnet network template only; money paths remain fail-closed

This tree is prepared as a **Mainnet candidate**. The environment template defaults to Mainnet network identity (`PI_NETWORK=mainnet`, `NEXT_PUBLIC_PI_SANDBOX=false`) while **every** A2U, withdrawal, payout-execution, and reward-settlement flag stays disabled.

Do not enable live Pi payouts, A2U, or withdrawals until:

1. Pi Developer Portal Mainnet app + Incoming/Outgoing wallet approvals exist  
2. A dedicated Mainnet Supabase project is provisioned and migrated  
3. Production secrets are generated (never reused from Testnet)  
4. Operator dual-control sign-off is recorded  

See `MAINNET-CANDIDATE-README.md` for the full checklist, fail-closed flag list, and GitHub push guidance.

---

## Inherited capability summary

The accepted-offer checkout reads the approved amount from a locked offer row, verifies the listing or SKU price snapshot, reserves inventory through the existing stock lifecycle and creates the canonical order. It does not accept a client discount. GHC and PI remain separate, each order keeps its existing payment flow, and the recovery group does not authorize a pooled payment. Return approval does not issue a refund.

Marketplace negotiation, verified reviews, seller relationships, economic statements, social graph integrity, transactional domain outbox, and identity/session boundaries from RUN647–RUN669 remain in source. RUN657 fail-closed payout defaults and RUN656 Discovery/Connect/Match integrity remain unchanged unless explicitly unlocked after Mainnet approvals.

## Migration note

Six migrations remain held on Testnet (RUN644, RUN648, RUN649, RUN650, RUN655, RUN656) and still require PostgreSQL acceptance. The last Mainnet reconciliation recorded **0** migrations and **0** application tables on the Mainnet Supabase project. Do not run `supabase db push` against Mainnet until a separate, approved bootstrap plan exists.

## Safety

- Server-only Pi backend SDK boundary is enforced  
- Fail-closed operator flags guard every money-moving path  
- `lib/server/economy/testnet-unlock.ts` continues to refuse unsafe unlocks on Production  
- No client-side secrets for Pi backend operations  

**This candidate is not production-certified.**
