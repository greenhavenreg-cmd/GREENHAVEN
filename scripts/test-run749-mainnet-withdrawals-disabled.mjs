import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const pkg=JSON.parse(readFileSync("package.json","utf8"))
const check="node scripts/check-run749-mainnet-withdrawals-disabled.mjs"
const test="node scripts/test-run749-mainnet-withdrawals-disabled.mjs"
for(const name of ["prebuild:checks","verify:static","audit:mainnet-release"]){
 const command=pkg.scripts?.[name]??""
 assert.ok(command.includes(check),`${name} must run the Mainnet withdrawal checker`)
 assert.ok(command.includes(test),`${name} must run the withdrawal gate regression test`)
}
for(const file of ["config/mainnet-release-contract.json","release/mainnet/release-contract.json"]){
 const p=JSON.parse(readFileSync(file,"utf8")).mainnetRestrictions??{}
 for(const key of ["piEarningsWithdrawalsEnabled","ghcToPiWithdrawalsEnabled","withdrawalRequestCreationEnabled","withdrawalExecutionEnabled","withdrawalOperatorSettlementEnabled","outgoingA2uEnabled"]) assert.equal(p[key],false,`${file}: ${key}`)
}
for(const [file,call] of [["app/api/identity/withdrawal-pin/route.ts","getWithdrawalPinStatus(auth.userId)"],["app/api/identity/pin-recovery/route.ts","getRecoveryStatus(auth.userId)"]]){
 const source=readFileSync(file,"utf8")
 assert.ok(source.includes("isMainnetDeployment()"),`${file} must deny Mainnet`)
 assert.ok(source.indexOf("if (isMainnetDeployment())")<source.indexOf(call),`${file} must deny before storage access`)
}
console.log("PASS withdrawal denial is wired into prebuild, static verification and Mainnet release audit")
console.log("PASS both active Mainnet contracts keep all six withdrawal/A2U switches false")
console.log("PASS PIN and PIN-recovery APIs deny Mainnet before storage access")
