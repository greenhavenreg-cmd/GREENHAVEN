import { hit } from "./state.mjs"
export const getWithdrawableBalance = async () => hit("getWithdrawableBalance", { ok: true })
