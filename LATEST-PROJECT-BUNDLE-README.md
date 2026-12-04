# GreenHaven current source bundle — RUN624

Parent: `GREENHAVEN-0_338_236-RUN623-MEDIA-SEND-RECONCILIATION-AND-RETRY-2026-12-04.zip`.

RUN624 closes an interaction gap between Feed cards and the full Post Detail sheet: Like and Save now reuse the canonical Feed handlers/state, while Comment and Share retain their shared handlers. Post Detail also exposes the shared report chooser and forwards optional report details to the detail-aware report domain. Compact report controls now meet the 44px touch-target baseline with visible keyboard focus. See `docs/RUN624-FEED-POST-DETAIL-ACTION-PARITY-2026-12-04.md`.

RUN623's media-send confirmation and in-session attachment retry remain included. Its retry metadata is in-memory only and is not a cross-restart durable queue. See `docs/RUN623-MEDIA-SEND-RECONCILIATION-AND-RETRY-2026-12-04.md`.

Focused verification in this run: RUN624 11/11, RUN623 11/11, RUN622 12/12, RUN621 9/9, and RUN620 13/13 (56/56 selected assertions). Changed TSX files passed TypeScript 5.8.3 syntax transpilation with zero syntax diagnostics. These are focused source checks, not full prebuild certification.

This is a source review candidate, not production approval. Full dependency-backed TypeScript, ESLint, full prebuild, Android/Pi Browser device acceptance, and Node 24.15.0 Next.js build remain outstanding. Testnet must verify mutation and retry replay behavior. No migration was applied, no database mutation, GitHub push, Vercel deployment or Mainnet operation occurred. Production remains NOT APPROVED.
