#!/usr/bin/env node
import { readFileSync } from "node:fs"
const read=(p)=>readFileSync(p,"utf8")
const spend=read("lib/server/economy/execute-spend-rpc.ts")
const helper=read("lib/server/economy/pi-only-commerce.ts")
const messaging=read("app/api/messaging/premium/route.ts")
const pay=read("app/api/marketplace/orders/[orderId]/pay/route.ts")
const ledger=read("app/api/economy/ledger/spend/route.ts")
const payouts=read("app/api/marketplace/payouts/route.ts")
const checks=[
 ["Mainnet identity is determined server-side",spend.includes("isMainnetDeployment()")],
 ["deployed Pi-only policy is required",spend.includes("isPiOnlyCommerceEnabled()")],
 ["known commercial GHC events are centrally blocked",spend.includes("MAINNET_PI_ONLY_BLOCKED_GHC_EVENTS")&&spend.includes("MARKETPLACE_PURCHASE")&&spend.includes("MESSAGING_PREMIUM")],
 ["policy denial has a stable error",spend.includes("GHC_SPEND_DISABLED_ON_MAINNET")],
 ["messaging premium maps policy denial to HTTP 403",messaging.includes('spend.error === "GHC_SPEND_DISABLED_ON_MAINNET" ? 403')],
 ["marketplace payment maps policy denial to HTTP 403",pay.includes('spendError === "GHC_SPEND_DISABLED_ON_MAINNET"\n        ? 403')],
 ["both ledger spend paths map policy denial to HTTP 403",(ledger.match(/GHC_SPEND_DISABLED_ON_MAINNET/g)||[]).length>=2],
 ["seller payout intake requires Pi currency",payouts.includes("PI_ONLY_PAYOUT_CURRENCY_REQUIRED")&&payouts.includes('currency !== "PI"')],
 ["Pi-only policy remains enforced on both deployed networks",helper.includes("if (isMainnetDeployment() || isTestnetDeployment()) return true")],
]
let failed=0;for(const [label,ok] of checks){console.log(`${ok?"PASS":"FAIL"} ${label}`);if(!ok)failed++}
console.log(`RUN749 Mainnet GHC commercial spend guard: ${checks.length-failed}/${checks.length} passed`);if(failed)process.exit(1)
