import fs from "node:fs"
import assert from "node:assert/strict"

const source = fs.readFileSync("components/ghc/session-lock-screen.tsx", "utf8")
const checks = [
  ["custom numeric keypad removed", !/\{\/\* Keypad \*\/\}|\[\"1\", \"2\", \"3\"/.test(source)],
  ["visible PIN input is rendered", /id=\"gh-device-pin\"/.test(source)],
  ["PIN is concealed by default and explicitly revealable", /type=\{pinVisible \? "text" : "password"\}/.test(source) && /Show PIN/.test(source)],
  ["native numeric keyboard is requested", /inputMode=\"numeric\"/.test(source)],
  ["PIN entry is restricted to digits", /replace\(\/\[\^0-9\]\/g, \"\"\)/.test(source)],
  ["PIN length remains bounded", /maxLength=\{PIN_MAX_LEN\}/.test(source)],
  ["hardware Enter key submits", /e\.key === \"Enter\"/.test(source)],
  ["existing secure unlock path remains", /return unlockWithPin\(pin\)/.test(source)],
  ["existing secure setup path remains", /configurePin\(pin\)/.test(source)],
  ["no custom digit/backspace controls remain", !/pushDigit|backspace|<Delete/.test(source)],
  ["four-digit hidden-entry guidance is present", /Exactly four digits · hidden while typing/.test(source)],
]
for (const [name, ok] of checks) {
  assert.ok(ok, name)
  process.stdout.write(`PASS ${name}\n`)
}
process.stdout.write(`RUN539: ${checks.length} checks passed\n`)
