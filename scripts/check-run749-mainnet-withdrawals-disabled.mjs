import fs from "node:fs"
import path from "node:path"

const root = process.cwd()
let passed = 0
let failed = 0
const read = (file) => fs.readFileSync(path.join(root, file), "utf8")
const check = (name, ok) => {
  if (ok) { passed += 1; console.log(`PASS ${name}`) }
  else { failed += 1; console.error(`FAIL ${name}`) }
}
const keys = ["piEarningsWithdrawalsEnabled","ghcToPiWithdrawalsEnabled","withdrawalRequestCreationEnabled","withdrawalExecutionEnabled","withdrawalOperatorSettlementEnabled","outgoingA2uEnabled"]
for (const file of ["config/mainnet-release-contract.json","release/mainnet/release-contract.json",".reconciliation/variants/main/config/mainnet-release-contract.json",".reconciliation/variants/main/release/mainnet/release-contract.json"]) {
  const p = JSON.parse(read(file)).mainnetRestrictions || {}
  check(`${file}: all withdrawal/A2U switches false`, keys.every(k => p[k] === false))
}
const env = read("config/mainnet.env.example")
check("Mainnet environment keeps PI A2U, payout requests/execution, GHC withdrawal and Paystack transfers off",[/^PI_A2U_ENABLED=0$/m,/^PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0$/m,/^PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0$/m,/^GHC_WITHDRAWALS_ENABLED=false$/m,/^PAYSTACK_TRANSFERS_ENABLED=false$/m].every(r=>r.test(env)))
const helper=read("lib/server/economy/withdrawal.ts")
check("Legacy GHC-to-Pi withdrawal requires non-Mainnet explicit Testnet profile",helper.includes("!isMainnetDeployment()")&&helper.includes('process.env.PI_NETWORK === "testnet"')&&helper.includes('process.env.GH_DEPLOYMENT_PROFILE === "testnet"')&&helper.includes('process.env.VERCEL_ENV !== "production"'))
const operator=read("app/api/economy/withdrawals/operator/route.ts")
check("Legacy operator settlement rejects Mainnet before status mutation",operator.includes('error: "MAINNET_WITHDRAWALS_DISABLED"')&&operator.indexOf("isMainnetDeployment()")<operator.indexOf("operatorSetWithdrawalStatus("))
const withdrawable=read("app/api/economy/earnings/withdrawable/route.ts")
check("Mainnet withdrawable endpoint exits before ledger access",withdrawable.includes("if (isMainnetDeployment())")&&withdrawable.indexOf("if (isMainnetDeployment())")<withdrawable.indexOf("getWithdrawableBalance(auth.userId)"))
const requestRoute=read("app/api/economy/earnings/withdrawals/route.ts")
check("Pi earnings request creation is Testnet-only and operator-gated",requestRoute.includes('process.env.PI_NETWORK !== "testnet"')&&requestRoute.includes('testnetOperatorFlag("PI_EARNINGS_PAYOUT_REQUESTS_ENABLED")'))
const execute=read("app/api/economy/earnings/withdrawals/execute/route.ts")
check("Pi A2U executor requires the closed-by-default Testnet gate",execute.includes("a2uTestnetGate(resolvePiSandbox()"))
const processRoute=read("app/api/economy/earnings/withdrawals/process/route.ts")
check("Pi payout processing requires explicit Testnet execution approval",processRoute.includes('testnetOperatorFlag("PI_EARNINGS_PAYOUT_EXECUTION_ENABLED")'))
const wallet=read("features/wallet/wallet-screen.tsx")
check("Mainnet wallet does not mount Pi withdrawal sheet or withdrawal PIN card",wallet.includes("!isMainnetClient() ? <PiWithdrawSheet")&&wallet.includes("!isMainnetClient() ? <WalletWithdrawalPinCard />"))
const dashboard=read("components/ghc/unified-earnings-dashboard.tsx")
check("Mainnet earnings dashboard hides withdrawal and reservation-release controls",dashboard.includes("!compact && !isMainnetClient()")&&dashboard.includes("compact && !isMainnetClient()"))
const variant=read(".reconciliation/variants/main/app/api/economy/earnings/withdrawable/route.ts")
check("Retained Mainnet variant uses disabled withdrawable endpoint",variant.includes("if (isMainnetDeployment())"))
const pin=read("app/api/identity/withdrawal-pin/route.ts")
check("Mainnet withdrawal PIN endpoint is disabled before PIN storage or verification",pin.includes("if (isMainnetDeployment())")&&pin.includes('error: "MAINNET_WITHDRAWALS_DISABLED"')&&pin.indexOf("if (isMainnetDeployment())")<pin.indexOf("getWithdrawalPinStatus(auth.userId)")&&pin.indexOf("if (isMainnetDeployment())")<pin.indexOf("setWithdrawalPin({ userId: auth.userId, pin: body.pin })"))
const recovery=read("app/api/identity/pin-recovery/route.ts")
check("Mainnet PIN recovery setup and reset are disabled before recovery RPCs",recovery.includes("if (isMainnetDeployment())")&&recovery.includes('error: "MAINNET_WITHDRAWALS_DISABLED"')&&recovery.indexOf("if (isMainnetDeployment())")<recovery.indexOf("getRecoveryStatus(auth.userId)")&&recovery.indexOf("if (isMainnetDeployment())")<recovery.indexOf("setupRecovery(auth.userId")&&recovery.indexOf("if (isMainnetDeployment())")<recovery.indexOf("resetPinWithAnswers(auth.userId"))
console.log(`RUN750 Mainnet withdrawal-disabled checks: ${passed}/${passed+failed}`)
if (failed) process.exitCode=1
