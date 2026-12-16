import { hit } from "./state.mjs"
export const resolveAuthenticatedUser = async () => hit("auth", { userId: "user_test_695" })
export const verifyPiAccessToken = async () => hit("verifyPiAccessToken", { ok: false })
