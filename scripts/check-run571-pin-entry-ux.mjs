#!/usr/bin/env node
/** RUN571 compact, accessible device and transaction PIN entry surfaces. */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const read = (p) => readFileSync(p, "utf8")
const device = read("components/ghc/session-lock-screen.tsx")
const transaction = read("components/ghc/secure-pin-input.tsx")
const pkg = JSON.parse(read("package.json"))
const lock = JSON.parse(read("package-lock.json"))
const checks = [
  ["device PIN reveal control is inside the input wrapper", /<div className="relative mt-2 w-full">[\s\S]*?aria-controls="gh-device-pin"[\s\S]*?<\/div> : <p/.test(device)],
  ["device PIN reveal control is icon-only and accessible", /aria-label=\{pinVisible \? "Hide PIN" : "Show PIN"\}/.test(device) && /aria-pressed=\{pinVisible\}/.test(device) && /<Eye size=\{18\}/.test(device)],
  ["device PIN stays concealed by default and numeric-only", /const \[pinVisible, setPinVisible\] = useState\(false\)/.test(device) && /type=\{pinVisible \? "text" : "password"\}/.test(device) && /inputMode="numeric"/.test(device) && /replace\(\/\[\^0-9\]\/g, ""\)\.slice\(0, PIN_MAX_LEN\)/.test(device)],
  ["device PIN exact four-digit limit remains enforced", /maxLength=\{PIN_MAX_LEN\}/.test(device) && /value\.length !== PIN_MAX_LEN/.test(device)],
  ["device lock screen copy is concise", device.includes('subtitle="Set a PIN to protect access to this device."') && device.includes('"Enter your device PIN to continue."') && !device.includes("Exactly four digits · hidden while typing")],
  ["device PIN entry is compact with reserved eye-control space", /h-\[3\.35rem\] w-full[\s\S]*?pr-14/.test(device) && /max-w-\[22rem\]/.test(device)],
  ["device PIN submit lock and busy state remain", device.includes("submitLockRef.current") && device.includes("disabled={busy || (requiresPin && activePin.length !== PIN_MAX_LEN)}")],
  ["transaction PIN reveal stays inside the field", /<div className="relative">[\s\S]*?aria-pressed=\{visible\}[\s\S]*?<\/button>[\s\S]*?<\/div>/.test(transaction)],
  ["transaction PIN reveal remains icon-only and accessible", /aria-label=\{visible \? `Hide \$\{label\}` : `Show \$\{label\}`\}/.test(transaction) && /aria-hidden="true"/.test(transaction)],
  ["transaction PIN remains six-digit numeric and concealed by default", /useState\(false\)/.test(transaction) && /type=\{visible \? "text" : "password"\}/.test(transaction) && /maxLength=\{6\}/.test(transaction) && /slice\(0, 6\)/.test(transaction)],
  ["transaction PIN keeps accessible optional hint and disabled guard", transaction.includes("aria-describedby={hint ? hintId : undefined}") && transaction.includes("disabled={disabled}")],
  ["release version synchronized", /^0\.338\.\d+$/.test(pkg.version) && Number(pkg.version.split(".")[2]) >= 224 && lock.version === pkg.version && lock.packages?.[""]?.version === pkg.version && read("lib/app-release.ts").includes(pkg.version)],
]
for (const [label, ok] of checks) { assert.ok(ok, label); console.log(`PASS ${label}`) }
console.log(`RUN571 PIN entry UX: ${checks.length}/${checks.length} passed`)
