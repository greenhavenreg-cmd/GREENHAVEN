# GreenHaven deployment target matrix — 2026-12-10

This is a read-only target map for the two intentionally separate deployment lanes. Project
identifiers, domain assignments, Supabase project identities and database migration-history
counts were checked against the connected Vercel and Supabase accounts on 2026-12-10.

| Lane | GitHub branch | Vercel project | Vercel project ID | Domain | Supabase project ref |
|---|---|---|---|---|---|
| Testnet | `testnet` | `greenhaven-testnet` | `prj_16pxyeNEBw7UPbiotf1xGmMnsTU5` | `https://greenhaven-testnet.vercel.app` | `jhlsjnmfpakvibuuoygx` |
| Mainnet | `main` | `greenhaven` | `prj_Pl1B1Ho0ltvqIfC65sHpzRQPDhti` | `https://greenhaven-mauve.vercel.app` | `zvxymzwahfafeuyxvpzz` |

## Vercel read-back

- Testnet domain `greenhaven-testnet.vercel.app` is verified and assigned to the `testnet` Git branch on the dedicated `greenhaven-testnet` project.
- Mainnet project `greenhaven` currently has the verified domain `greenhaven-mauve.vercel.app`.
- The old Mainnet hostname `greenhaven-chi.vercel.app` is stale and must not be configured in current Production settings.
- Historical Vercel project IDs in older audit reports are retained as historical records. The current Mainnet project ID is the one in the table above.
- The current Testnet project's latest deployment was read as `READY` with a Preview target. This is not evidence that the current source archive has been deployed or accepted.
- No branch setting, environment variable, deployment, or domain assignment was changed during this read-back.

## Supabase read-back

- Both projects are `ACTIVE_HEALTHY`, in `eu-west-1`, running PostgreSQL 17.
- Testnet Supabase migration history currently returns **268 records**. This is not a one-to-one reconciliation against the 274 source SQL files; preserve the existing source-to-remote mapping and do not replay or manually edit migration history.
- Mainnet Supabase migration history currently returns **124 records**. The RUN673 live reconciliation records 102 public tables with RLS enabled, 287 public functions, no storage buckets, 199 source migrations not applied and 36 overwrite-risk migrations. Mainnet remains **HOLD**.
- Do not run `supabase db push`, bulk replay, or migration-history repair. The Mainnet live-only SQL and remaining source migration rewrite/rehearsal gates must be completed first. Testnet's six held migrations also require acceptance and a safe rehearsal.

## Environment and money-movement boundaries

- Testnet runtime values belong only in the dedicated `greenhaven-testnet` Vercel Preview project and the Testnet Supabase/Pi app.
- Mainnet runtime values belong only in the `greenhaven` Vercel Production project and the Mainnet Supabase/Pi app, after database and Pi Mainnet readiness gates.
- Never copy service-role keys, Pi API keys, wallet seeds, JWT secrets, cron secrets, or any other privileged credential between lanes.
- All Pi payout-request intake, payout execution and automatic execution remain disabled in the current source baseline. Mainnet payout, withdrawal, reward settlement, referral settlement, Paystack transfers and all other money-moving paths remain fail-closed.
- The root `.env.example` intentionally remains Testnet-sandbox and fail-closed to satisfy the RUN449 contract. The separate `config/mainnet.env.example` is a credential-free Mainnet candidate profile, not an instruction to activate Production.

## Release gate

These archives are corrected source candidates, not certified releases. The available review runtime was Node `22.16.0`; the project requires Node `^24.15.0`. Full prebuild, complete static suite, typecheck, ESLint, fresh `npm audit`, Next.js build, database acceptance, and device/Pi Browser acceptance remain outstanding. Do not push, deploy, apply migrations, or enable money movement based solely on these archives.
