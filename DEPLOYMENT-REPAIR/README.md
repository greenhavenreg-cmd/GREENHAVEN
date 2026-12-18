# Vercel deployment profile separation

- `mainnet-vercel.json` is the root `vercel.json` for the `main` branch. It deliberately does not run the Testnet-only deployment preflight.
- `testnet-vercel.json` is the root `vercel.json` for the `testnet` branch. It runs `scripts/preflight-testnet-deployment.mjs`.
- The two profiles retain identical security headers and cron configuration.
- Never copy one environment profile into the other branch. A push to `main` may trigger the Production deployment; Mainnet remains unapproved until its release gates and live Pi Browser acceptance are complete.
