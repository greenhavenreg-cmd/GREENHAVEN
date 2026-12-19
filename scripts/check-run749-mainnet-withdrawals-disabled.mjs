import fs from "node:fs"
import path from "node:path"

const root = process.cwd()
let passed = 0
let failed = 0
const read = (file) => fs.readFileSync(path.join(root, file), "utf8")
const check = (name, ok) => {
  if (ok) {
    passed += 1
    console.log(`PASS ${name}`)
  } else {
    failed += 1
    console.error(`FAIL ${name}`)
  }
}

const contracts = [
  "config/mainnet-release-contract.json",
  "release/mainnet/release-contract.json",
  ".reconciliation/variants/main/config/mainnet-release-contract.json",
  ".reconciliation/variants/main/release/mainnet/release-contract.json",
]
for (const file of contracts) {
  const contract = JSON.parse(read(file))
  const r = contract.mainnetRestrictions || {}
  check(`${file}: all withdrawal and outgoing A2U switches are false`,
    r.piEarningsWithdrawalsEnabled === false &&
    r.ghcToPiWithdrawalsEnabled === false &&
    r.withdrawalRequestCreationEnabled === false &&
    r.withdrawalExecutionEnabled === false &&
    r.withdrawalOperatorSettlementEnabled === false &&
    r.outgoingA2uEnabled === false)
}

const env = read("config/mainnet.env.example")
check("Mainnet environment template keeps all payout rails off", [
  /^PI_A2U_ENABLED=0$/m,
  /^PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0$/m,
  /^PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0$/m,
  /^GHC_WITHDRAWALS_ENABLED=false$/m,
  /^PAYSTACK_TRANSFERS_ENABLED=false$/m,
].every((pattern) => pattern.test(env)))

const withdrawal = read("lib/server/economy/withdrawal.ts")
check("legacy GHC-to-Pi withdrawal requires explicit non-Mainnet Testnet profile", 
  withdrawal.includes("!isMainnetDeployment()") &&
  withdrawal.includes('process.env.PI_NETWORK === "testnet"') &&
  withdrawal.includes('process.env.GH_DEPLOYMENT_PROFILE === "testnet"') &&
  withdrawal.includes('process.env.VERCEL_ENV !== "production"'))

const operator = read("app/api/economy/withdrawals/operator/route.ts")
check("legacy operator settlement endpoint rejects Mainnet before status mutation",
  operator.includes('error: "MAINNET_WITHDRAWALS_DISABLED"') &&
  operator.indexOf("isMainnetDeployment()") < operator.indexOf("operatorSetWithdrawalStatus("))

const withdrawable = read("app/api/economy/earnings/withdrawable/route.ts")
check("Mainnet withdrawable endpoint returns disabled zero snapshot before ledger access",
  withdrawable.includes("if (isMainnetDeployment())") &&
  withdrawable.includes('reason: "MAINNET_OUTGOING_WALLET_NOT_APPROVED"') &&
  withdrawable.indexOf("if (isMainnetDeployment())") < withdrawable.indexOf("getWithdrawableBalance(auth.userId)"))

const requestRoute = read("app/api/economy/earnings/withdrawals/route.ts")
check("Pi earnings request creation is Testnet-only and operator-gated",
  requestRoute.includes('process.env.PI_NETWORK !== "testnet"') &&
  requestRoute.includes('testnetOperatorFlag("PI_EARNINGS_PAYOUT_REQUESTS_ENABLED")'))

const execute = read("app/api/economy/earnings/withdrawals/execute/route.ts")
check("Pi A2U executor is behind the Testnet-only gate", execute.includes("a2uTestnetGate(resolvePiSandbox()"))
const processRoute = read("app/api/economy/earnings/withdrawals/process/route.ts")
check("Pi withdrawal processing requires the explicit Testnet execution flag", processRoute.includes('testnetOperatorFlag("PI_EARNINGS_PAYOUT_EXECUTION_ENABLED")'))

const wallet = read("features/wallet/wallet-screen.tsx")
check("Mainnet wallet does not mount Pi withdrawal sheet or withdrawal PIN card",
  wallet.includes("!isMainnetClient() ? <PiWithdrawSheet") &&
  wallet.includes("!isMainnetClient() ? <WalletWithdrawalPinCard />"))
const dashboard = read("components/ghc/unified-earnings-dashboard.tsx")
check("Mainnet earnings dashboard hides withdrawal and reservation-release controls",
  dashboard.includes("!compact && !isMainnetClient()") && dashboard.includes("compact && !isMainnetClient()"))

const variantRoute = read(".reconciliation/variants/main/app/api/economy/earnings/withdrawable/route.ts")
check("retained Mainnet variant uses the same disabled withdrawable endpoint", 
  variantRoute.includes("if (isMainnetDeployment())") && variantRoute.includes('reason: "MAINNET_OUTGOING_WALLET_NOT_APPROVED"'))

const pin = read("app/api/identity/withdrawal-pin/route.ts")
check("Mainnet withdrawal PIN endpoint is disabled before PIN storage or verification", 
  pin.includes("if (isMainnetDeployment())") &&
  pin.includes('error: "MAINNET_WITHDRAWALS_DISABLED"') &&
  pin.indexOf("if (isMainnetDeployment())") < pin.indexOf("getWithdrawalPinStatus(auth.userId)") &&
  pin.indexOf("if (isMainnetDeployment())") < pin.indexOf("setWithdrawalPin({ userId: auth.userId, pin: body.pin })"))

const pinRecovery = read("app/api/identity/pin-recovery/route.ts")
check("Mainnet withdrawal PIN recovery setup and reset are disabled before recovery RPCs", 
  pinRecovery.includes("if (isMainnetDeployment())") &&
  pinRecovery.includes('error: "MAINNET_WITHDRAWALS_DISABLED"') &&
  pinRecovery.indexOf("if (isMainnetDeployment())") < pinRecovery.indexOf("getRecoveryStatus(auth.userId)") &&
  pinRecovery.indexOf("if (isMainnetDeployment())") < pinRecovery.indexOf("setupRecovery(auth.userId") &&
  pinRecovery.indexOf("if (isMainnetDeployment())") < pinRecovery.indexOf("resetPinWithAnswers(auth.userId"))

console.log(`RUN749 Mainnet withdrawal-disabled checks: ${passed}/${passed + failed}`)
if (failed) process.exitCode = 1
