import { hit } from "./state.mjs"
export const getWalletAuthorization = async () => hit("getWalletAuthorization", { ok: true })
export const grantWalletAuthorization = async () => hit("grantWalletAuthorization", { ok: true })
export const revokeWalletAuthorization = async () => hit("revokeWalletAuthorization", { ok: true, revoked: true })
