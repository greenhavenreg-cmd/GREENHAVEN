# RUN686 — Testnet full-feature activation

- Candidate: `gh-connect@0.338.271`
- Source: supplied RUN685 Mainnet-era candidate, with Testnet-specific profile and activation contract.
- Pi network: Testnet; SDK sandbox enabled.
- Enabled: Pi/GHC commerce, GHC purchase with Pi, tips, referrals, activity rewards, registration bonus, Curation redistribution, GHC withdrawals, Marketplace seller payouts, membership and existing platform feature surfaces.
- Pi earnings payouts: manual request and guarded execution enabled in Testnet profile; automatic execution disabled.
- NGN bank transfers: Test provider only; live transfers explicitly unapproved.
- Root `.env.example` remains safe/fail-closed; full activation is in `config/testnet.env.example`.
- No database migration, Supabase mutation, GitHub push, Vercel environment change or deployment performed.
- This source/configuration candidate does not certify live Pi Portal, Vercel, Supabase or provider setup.
