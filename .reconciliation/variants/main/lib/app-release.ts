/** Release identity; session integrity and release gates are versioned with this source. */
export const APP_RELEASE_VERSION = "0.338.274"

/** Concise, privacy-safe release note shown in the authenticated in-app update notice. */
export const APP_RELEASE_SUMMARY =
  "Moves Matching outbox scheduling to Vercel Schedules for Testnet while preserving the worker's timing-safe CRON_SECRET authorization."
