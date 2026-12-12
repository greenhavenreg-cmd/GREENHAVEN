/** Release identity; session integrity and release gates are versioned with this source. */
export const APP_RELEASE_VERSION = "0.338.272"

/** Concise, privacy-safe release note shown in the authenticated in-app update notice. */
export const APP_RELEASE_SUMMARY =
  "Repairs the withdrawal single-entrypoint regression contract to validate the current explicit Testnet A2U settlement gate without weakening server-side payout safeguards."
