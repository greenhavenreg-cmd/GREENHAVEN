/** Release identity; session integrity and release gates are versioned with this source. */
export const APP_RELEASE_VERSION = "0.338.186"

/** Concise, privacy-safe release note shown in the authenticated in-app update notice. */
export const APP_RELEASE_SUMMARY =
  "Fixes server-confirmed registration completion and onboarding navigation, adds a bounded retry timeout, and sequences the daily GHC claim entry point after the daily welcome moment."
