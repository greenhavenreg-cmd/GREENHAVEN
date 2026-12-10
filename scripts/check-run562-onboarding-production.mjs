#!/usr/bin/env node
/** RUN562 onboarding, local device PIN and onboarding persistence contract. */
import { readFileSync, existsSync } from "node:fs"
const read = (p) => readFileSync(p, "utf8")
const lock = read("components/ghc/session-lock-screen.tsx")
const security = read("lib/session-security.ts")
const onboarding = read("components/ghc/onboarding.tsx")
const session = read("contexts/session-lock-context.tsx")
const pkg = JSON.parse(read("package.json"))
const pkgLock = JSON.parse(read("package-lock.json"))
const checks = []
const groups = [
  ["ExactPinPolicy", [
    security.includes("PIN_MIN_LEN = 4"), security.includes("PIN_MAX_LEN = 4"), security.includes("PIN_LENGTH = 4"), security.includes("cleaned.length !== PIN_LENGTH"), security.includes("PIN must be exactly"), security.includes("x.length !== PIN_LENGTH"), security.includes("MAX_PIN_FAILURES = 5"), security.includes("lockedUntil"), security.includes("hashPin(cleaned, salt)"), security.includes("    pinHash,")]],
  ["PinInputUX", [
    lock.includes('type={pinVisible ? "text" : "password"}'), lock.includes('aria-label={pinVisible ? "Hide PIN" : "Show PIN"}'), lock.includes("aria-pressed={pinVisible}"), lock.includes('inputMode="numeric"'), lock.includes("maxLength={PIN_MAX_LEN}"), lock.includes('replace(/[^0-9]/g, "").slice(0, PIN_MAX_LEN)'), lock.includes("autoComplete=\"off\""), lock.includes('placeholder="Enter PIN"') && lock.includes('aria-label={mode === "setup" && phase === "confirm" ? "Confirm four-digit device PIN" : "Four-digit device PIN"}'), lock.includes("autoSubmitValueRef.current === pin"), lock.includes("disabled={busy || (requiresPin && activePin.length !== PIN_MAX_LEN)}")]],
  ["PinSetupAndUnlock", [
    lock.includes('mode="setup"'), lock.includes('mode="unlock"'), lock.includes('mode === "setup" && phase === "enter"'), lock.includes('mode === "setup" && phase === "confirm"'), lock.includes("confirmPin !== pin"), lock.includes("Enter exactly ${PIN_MAX_LEN} digits"), lock.includes("Unlock this device"), lock.includes("Continue with Pi"), lock.includes("requiresPin={pinConfigured}"), lock.includes("void reinitialize()")]],
  ["SecurityBoundary", [
    security.includes("PIN is DEVICE UNLOCK only"), security.includes("must never be sent for API auth"), security.includes("Only a per-user salted hash is stored on-device"), security.includes("SHA-256(salt:pin)"), security.includes("not MFA"), security.includes("Financial authority remains server session"), security.includes("isStableGhUserId(userId)"), security.includes("timingSafeEqualStr(candidate, rec.pinHash)"), session.includes("setSecurityState(\"REAUTH_REQUIRED\")"), session.includes("setSoftLocked(true)")]],
  ["WelcomeAndShell", [
    onboarding.includes('phase === "splash"'), onboarding.includes('setPhase("welcome")'), onboarding.includes('phase === "welcome"'), onboarding.includes('title: "Connect"'), onboarding.includes('title: "Communicate"'), onboarding.includes('title: "Earn"'), onboarding.includes('title: "Use"'), onboarding.includes("finishSetupForNow"), onboarding.includes("completeOnboarding()"), onboarding.includes("aria-label=\"GreenHaven account setup\"")]],
  ["ProfileStep", [
    onboarding.includes("Make GreenHaven yours"), onboarding.includes("gh-onboard-first-name"), onboarding.includes("gh-onboard-last-name"), onboarding.includes("gh-onboard-birth-date"), onboarding.includes("gh-onboard-gender"), onboarding.includes("prefer-not-to-say"), onboarding.includes("isAdultFromBornDate"), onboarding.includes("LocationPicker"), onboarding.includes("locationPrivacy: \"locality\""), onboarding.includes("formData.bio.length}/500")]],
  ["GoalsStep", [
    onboarding.includes("What brings you here?"), onboarding.includes('value: "friendship"'), onboarding.includes('value: "dating"'), onboarding.includes('value: "networking"'), onboarding.includes('value: "business"'), onboarding.includes('value: "collaboration"'), onboarding.includes('value: "communities"'), onboarding.includes('value: "mentorship"'), onboarding.includes("aria-pressed={selected}"), onboarding.includes("const intents = next")]],
  ["InterestsStep", [
    onboarding.includes("Choose your interests"), onboarding.includes("Object.entries(INTERESTS).map"), onboarding.includes("INTEREST_ICONS[interest]"), onboarding.includes("formData.interests.length >= 12"), onboarding.includes("/12 selected"), onboarding.includes("Remove one to add another"), onboarding.includes("aria-pressed={selected}"), onboarding.includes("setErrors((current) => ({ ...current, interests: \"\" }))"), onboarding.includes("formData.interests.length ? await updateProfile({ interests: formData.interests }) : true"), onboarding.includes("This helps us show relevant content")]],
  ["PhotoStep", [
    onboarding.includes("Add photos"), onboarding.includes("formData.photos.length >= 6"), onboarding.includes("file.type.startsWith(\"image/\")"), onboarding.includes("10 * 1024 * 1024"), onboarding.includes("compressForAvatar(file)"), onboarding.includes("uploadDurableMedia(blob"), onboarding.includes('category: "avatars"'), onboarding.includes("uploaded.kind !== \"image\""), onboarding.includes("input.value = \"\""), onboarding.includes("formData.photos.length ? await updateProfile({ photos: formData.photos }) : true")]],
  ["ReviewAndPersistence", [
    onboarding.includes("Review your profile"), onboarding.includes("Your setup summary"), onboarding.includes("Connection goals"), onboarding.includes("Interests"), onboarding.includes("Photos"), onboarding.includes("buildOnboardingProfilePatch"), onboarding.includes("Your latest onboarding changes could not be saved"), onboarding.includes("stepTransitionRef.current"), onboarding.includes("setStepSaving(true)"), onboarding.includes("setStepSaving(false)")]],
  ["ReleaseAndAccessibility", [
    onboarding.includes("Step {current} of {total}"), onboarding.includes("aria-label={`Onboarding progress"), onboarding.includes("role=\"alert\""), onboarding.includes("aria-label=\"Upload a profile photo\""), onboarding.includes("Profile preview"), onboarding.includes("Your date of birth is used for age eligibility checks"), onboarding.includes("Skip for now"), onboarding.includes("disabled={finishing || uploading || stepSaving}"), /^0\.338\.\d+$/.test(pkg.version) && Number(pkg.version.split(".")[2]) >= 224, pkgLock.version === pkg.version && pkgLock.packages?.[""]?.version === pkg.version]],
]
for (const [area, controls] of groups) {
  if (controls.length !== 10) throw new Error(`${area} expected 10 controls, got ${controls.length}`)
  controls.forEach((ok, i) => checks.push([`${area}: control ${i + 1}`, Boolean(ok)]))
}
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${label}`); if (!ok) failed++ }
console.log(`RUN562 onboarding production contract: ${checks.length - failed}/${checks.length} controls passed.`)
if (failed || !existsSync("docs/RUN562-ONBOARDING-DEVICE-PIN-PRODUCTION-2026-12-02.md")) process.exit(1)
