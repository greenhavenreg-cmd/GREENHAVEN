# GreenHaven / GH-CONNECT

**Current source version:** `0.338.269`  
**Candidate:** MAINNET-CANDIDATE-2026-12-10 (based on RUN669)  
**Accepted user baseline:** RUN547 (`0.338.200`)  
**Production domain:** `https://greenhaven-chi.vercel.app`  
**Production status:** **NOT APPROVED** — Mainnet candidate only; money paths remain fail-closed

## Environment template contract

- Root `.env.example` remains **Testnet-fenced** (`PI_NETWORK=testnet`, `NEXT_PUBLIC_PI_SANDBOX=true`) so RUN449 and Vercel prebuild pass.
- Testnet Preview activation lives in `config/testnet-payments.env.example` (never Production).
- Mainnet network identity lives in `config/mainnet.env.example` (execution flags still OFF).

Copy Mainnet values into Vercel Production only after Pi wallet approvals, Mainnet Supabase bootstrap, and dual-control sign-off. See `MAINNET-CANDIDATE-README.md`.

---

## Inherited capability summary

The accepted-offer checkout reads the approved amount from a locked offer row, verifies the listing or SKU price snapshot, reserves inventory through the existing stock lifecycle and creates the canonical order. It does not accept a client discount. GHC and PI remain separate. Marketplace negotiation, verified reviews, social graph integrity, transactional domain outbox, and identity/session boundaries from RUN647–RUN669 remain in source. RUN657 fail-closed payout defaults remain unchanged unless explicitly unlocked after Mainnet approvals.

## Migration note

Six migrations remain held on Testnet (RUN644, RUN648, RUN649, RUN650, RUN655, RUN656). The last Mainnet reconciliation recorded **0** migrations and **0** application tables on the Mainnet Supabase project. Do not run `supabase db push` against Mainnet until a separate, approved bootstrap plan exists.

## Safety

- Server-only Pi backend SDK boundary is enforced  
- Fail-closed operator flags guard every money-moving path  
- `lib/server/economy/testnet-unlock.ts` continues to refuse unsafe unlocks on Production  
- Root env template satisfies RUN449  

**This candidate is not production-certified.**
