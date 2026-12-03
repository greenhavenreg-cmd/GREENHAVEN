#!/usr/bin/env node
/** RUN563 six-digit transaction/withdrawal PIN UI and security-boundary contract. */
import { readFileSync, existsSync } from "node:fs"
const read = (p) => readFileSync(p, "utf8")
const field = read("components/ghc/secure-pin-input.tsx")
const card = read("components/ghc/wallet-withdrawal-pin-card.tsx")
const recovery = read("components/ghc/pin-recovery-panel.tsx")
const route = read("app/api/identity/withdrawal-pin/route.ts")
const domain = read("lib/server/identity/withdrawal-pin.ts")
const proof = read("lib/server/identity/withdrawal-pin-proof.ts")
const recoveryRoute = read("app/api/identity/pin-recovery/route.ts")
const recoveryDomain = read("lib/server/identity/pin-recovery.ts")
const pkg = JSON.parse(read("package.json")); const lock = JSON.parse(read("package-lock.json"))
const groups = [
 ["ConcealedInput", [field.includes('type={visible ? "text" : "password"}'), field.includes('aria-label={visible ? `Hide ${label}` : `Show ${label}`}'), field.includes("aria-pressed={visible}"), field.includes('inputMode="numeric"'), field.includes('maxLength={6}'), field.includes('replace(/[^0-9]/g, "").slice(0, 6)'), field.includes("spellCheck={false}"), field.includes("autoCapitalize=\"off\""), !field.includes("Exactly 6 digits · hidden while typing") && field.includes("{hint ? <p"), field.includes("disabled={disabled}")]],
 ["SetupAndChange", [card.includes('label="Create 6-digit PIN"'), card.includes('label="Confirm PIN"'), card.includes('label="Current PIN"'), card.includes('label="New 6-digit PIN"'), card.includes('label="Confirm new PIN"'), card.includes("pin.length !== 6"), card.includes("confirmPin.length !== 6"), card.includes("newPin.length !== 6"), card.includes("newPin !== newPinConfirm"), card.includes("disabled={busy}")]],
 ["RecoveryAndVisibility", [recovery.includes('label="New 6-digit PIN"'), recovery.includes('label="Confirm PIN"'), recovery.includes("SecurePinInput"), recovery.includes("newPin.length !== 6"), recovery.includes("newPin !== confirmPin"), recoveryRoute.includes("isValidPinFormat(body.newPin)"), recoveryRoute.includes("isWeakPin(body.newPin)"), recoveryDomain.includes("hash(newPin, salt)"), recoveryDomain.includes("gh_withdrawal_pin_recovery_reset_pin"), recovery.includes("onPinReset")]],
 ["ServerFormatAndStrength", [domain.includes("/^\\d{6}$/"), domain.includes("export function isWeakPin"), domain.includes("timingSafeEqual"), domain.includes("MAX_ATTEMPTS"), domain.includes("gh_withdrawal_pin_begin_attempt"), domain.includes("gh_withdrawal_pin_attempt_succeeded"), route.includes("isValidPinFormat(body.pin)"), route.includes("isWeakPin(body.pin)"), route.includes("PIN_MISMATCH"), route.includes("PIN_ALREADY_CONFIGURED")]],
 ["ProofAndIdentity", [proof.includes("issuePinProof"), proof.includes("checkPinProof"), proof.includes("idempotencyKey"), route.includes("resolveAuthenticatedUser"), route.includes("auth.userId"), route.includes("pinProofConfigured"), route.includes("Cache-Control"), route.includes("readBoundedJson"), route.includes("checkDurableRateLimit"), route.includes("never returns hash")]],
 ["RecoverySafety", [recoveryDomain.includes("hash(normalized[index], salt)"), recoveryDomain.includes("record_failure"), recoveryDomain.includes("RECOVERY_LOCKED"), recoveryDomain.includes("randomBytes"), recoveryRoute.includes("checkDurableRateLimit"), recoveryRoute.includes("resolveAuthenticatedUser"), recoveryRoute.includes("readBoundedJson"), recoveryRoute.includes("isValidPinFormat"), recoveryRoute.includes("isWeakPin"), recoveryRoute.includes("resetPinWithAnswers")]],
 ["WalletWiring", [card.includes("/api/identity/withdrawal-pin"), card.includes('action: "set"'), card.includes('action: "change"'), card.includes("PinRecoveryPanel"), card.includes("void refresh()"), card.includes("PIN active"), card.includes("required for every Pi withdrawal"), card.includes("lockedUntil"), card.includes("Pi wallet passphrase"), card.includes("not stored in browser storage")]],
 ["PrivacyAndClarity", [card.includes("four-digit device-unlock PIN"), card.includes("Other transaction types retain their own authorization rules"), card.includes("Reveal only when your screen is private"), field.includes("aria-describedby"), field.includes("useId()"), field.includes("type={visible ? \"text\" : \"password\"}"), field.includes("aria-hidden=\"true\""), field.includes("focus-visible:ring-2"), card.includes("role=\"alert\""), card.includes("aria-live=\"polite\"")]],
 ["NoClientAuthority", [domain.includes("scryptSync"), domain.includes("randomBytes"), domain.includes("timingSafeEqual"), route.includes("}, 401)"), route.includes("? 423"), route.includes("PIN_PROOF_SECRET_MISSING"), recoveryRoute.includes("? 423"), proof.includes("timingSafeEqual"), !card.includes("localStorage"), !card.includes("sessionStorage")]],
 ["ReleaseIntegrity", [pkg.version === "0.338.224", lock.version === pkg.version, lock.packages?.[""]?.version === pkg.version, read("lib/app-release.ts").includes("0.338.224"), existsSync("docs/RUN563-TRANSACTION-PIN-HARDENING-2026-12-02.md"), existsSync("docs/UPGRADE-WORKLOG-0.338.218.md"), read("docs/SOURCE_OF_TRUTH.md").includes("RUN547 remains the accepted user-designated source of truth"), read("docs/PROJECT_TRUTH.md").includes("NOT APPROVED"), read("VERIFIED_MANIFEST.txt").includes("MIGRATION"), existsSync("components/ghc/secure-pin-input.tsx")]],
]
let failed = 0
for (const [area, controls] of groups) { if (controls.length !== 10) throw new Error(`${area}: expected 10 controls`); controls.forEach((ok, i) => { console.log(`${ok ? "PASS" : "FAIL"} ${area}: ${i+1}`); if (!ok) failed++ }) }
console.log(`RUN563 transaction PIN hardening: ${groups.length * 10 - failed}/${groups.length * 10} controls passed.`)
if (failed) process.exit(1)
