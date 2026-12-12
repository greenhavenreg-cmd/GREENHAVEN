import { hit } from "./state.mjs"
export const rpcClaimPending = async () => hit("rpcClaimPending", { ok: true })
