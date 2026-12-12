import { hit } from "./state.mjs"
export const verifyWalletConsentProof = async () => hit("verifyWalletConsentProof", { ok: false, error: "IDENTITY_MISMATCH" })
export const WALLET_CONSENT_MESSAGES = {}
export const walletConsentFailureStatus = () => hit("walletConsentFailureStatus", 403)
