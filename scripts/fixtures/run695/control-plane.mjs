import { hit } from "./state.mjs"
export const checkDurableRateLimit = async () => hit("rateLimit", { ok: true })
export const durableRateLimitCode = () => hit("rateLimitCode", "RATE_LIMITED")
export const durableRateLimitStatus = () => hit("rateLimitStatus", 429)
