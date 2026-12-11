# GreenHaven Testnet release boundary

This project uses the repository-root `.env.example` and its own Pi Developer Portal Testnet app, Vercel Preview project, Supabase Testnet database, credentials, Storage and migration history. Never copy the Mainnet profile in `../mainnet/.env.example` into this project. The Mainnet-only migration `20261211220000_run684_mainnet_atomic_pi_marketplace.sql` is explicitly excluded from Testnet.
