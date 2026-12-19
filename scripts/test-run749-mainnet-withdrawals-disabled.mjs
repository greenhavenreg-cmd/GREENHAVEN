#!/usr/bin/env node
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const pkg = JSON.parse(readFileSync("package.json", "utf8"))
const checker = "node scripts/check-run749-mainnet-withdrawals-disabled.mjs"
const regression = "node scripts/test-run749-mainnet-withdrawals-disabled.mjs"

for (const scriptName of ["prebuild:checks", "verify:static", "audit:mainnet-release"]) {
  const command = pkg.scripts?.[scriptName] ?? ""
  assert.ok(command.includes(checker), `${scriptName} must execute the Mainnet withdrawal-disabled checker`)
  assert.ok(command.includes(regression), `${scriptName} must execute the withdrawal gate wiring regression test`)
}

for (const file of ["config/mainnet-release-contract.json", "release/mainnet/release-contract.json"]) {
  const contract = JSON.parse(readFileSync(file, "utf8"))
  const policy = contract.mainnetRestrictions ?? {}
  for (const key of [
    "piEarningsWithdrawalsEnabled",
    "ghcToPiWithdrawalsEnabled",
    "withdrawalRequestCreationEnabled",
    "withdrawalExecutionEnabled",
    "withdrawalOperatorSettlementEnabled",
    "outgoingA2uEnabled",
  ]) {
    assert.equal(policy[key], false, `${file}: ${key} must remain false`)
  }
}

console.log("PASS RUN749 withdrawal protection is wired into prebuild, static verification and Mainnet release audit")
console.log("PASS both active Mainnet release contracts preserve all six disabled controls")

for (const [file, operation] of [
  ["app/api/identity/withdrawal-pin/route.ts", "getWithdrawalPinStatus(auth.userId)"],
  ["app/api/identity/pin-recovery/route.ts", "getRecoveryStatus(auth.userId)"],
]) {
  const source = readFileSync(file, "utf8")
  assert.ok(source.includes("isMainnetDeployment()"), `${file} must reject Mainnet`)
  assert.ok(source.indexOf("if (isMainnetDeployment())") < source.indexOf(operation), `${file} must reject before storage access`)
}
console.log("PASS withdrawal PIN and recovery endpoints fail closed before Mainnet storage access")
