#!/usr/bin/env node
/** RUN725: fail-closed source contract for the Testnet/Mainnet dual deployment boundary. */
import fs from 'node:fs'
const read = (p) => fs.readFileSync(p, 'utf8')
const testnet = read('config/testnet.env.example')
const mainnet = read('config/mainnet.env.example')
const releaseMainnet = read('release/mainnet/.env.example')
const policy = JSON.parse(read('config/migration-reconciliation-policy.json'))
const parity = JSON.parse(read('config/release-parity.json'))
const mainnetContract = JSON.parse(read('config/mainnet-release-contract.json'))
const testnetWorkflow = read('.github/workflows/supabase-testnet-migrations.yml')
const mainnetWorkflow = read('.github/workflows/supabase-mainnet-migration-preflight.yml')
const applyOrder = read('supabase/TESTNET_APPLY_ORDER.md')
const sourceManifest = read('MIGRATION-SOURCE-MANIFEST.csv')
const messagingGrantFile = '20261224110000_run757_testnet_messaging_message_insert_grant.sql'
const messagingGrantSql = read('supabase/migrations/' + messagingGrantFile)
const scripts = JSON.parse(read('package.json')).scripts
const checks = []
const add = (name, ok) => { checks.push(Boolean(ok)); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`) }
const value = (src, key) => src.match(new RegExp(`^${key}=(.*)$`, 'm'))?.[1]?.trim() ?? null
const has = (src, line) => src.split(/\r?\n/).includes(line)
const testRef = policy.environments?.testnet?.projectRef
const mainRef = policy.environments?.mainnet?.projectRef
const testWorkflowRef = testnetWorkflow.match(/jhlsjnmfpakvibuuoygx|[a-z]{20}/)?.[0]
const mainUrl = value(mainnet, 'SUPABASE_URL')
const testUrl = value(testnet, 'SUPABASE_URL')
const clientMessageInsertGrant = /\bGRANT\b[^\n]*\bTO\s+(?:PUBLIC|anon|authenticated)\b/i
add('Testnet deployment profile is explicitly Testnet in server and browser config', has(testnet,'GH_DEPLOYMENT_PROFILE=testnet') && has(testnet,'NEXT_PUBLIC_GH_DEPLOYMENT_PROFILE=testnet'))
add('Testnet selects Pi Testnet and SDK sandbox', has(testnet,'PI_NETWORK=testnet') && has(testnet,'NEXT_PUBLIC_PI_SANDBOX=true'))
add('Mainnet deployment profile is explicitly Mainnet in server and browser config', has(mainnet,'GH_DEPLOYMENT_PROFILE=mainnet') && has(mainnet,'NEXT_PUBLIC_GH_DEPLOYMENT_PROFILE=mainnet'))
add('Mainnet selects Pi Mainnet and disables SDK sandbox', has(mainnet,'PI_NETWORK=mainnet') && has(mainnet,'NEXT_PUBLIC_PI_SANDBOX=false'))
add('Mainnet template and release template are byte-identical', mainnet === releaseMainnet)
add('canonical Testnet and Mainnet migration project refs are present and distinct', typeof testRef === 'string' && /^[a-z]{20}$/.test(testRef) && typeof mainRef === 'string' && /^[a-z]{20}$/.test(mainRef) && testRef !== mainRef)
add('Mainnet URL matches canonical Mainnet migration project ref', mainUrl === `https://${mainRef}.supabase.co` && value(mainnet,'NEXT_PUBLIC_SUPABASE_URL') === mainUrl)
add('Testnet profile does not embed a Mainnet Supabase URL or project ref', !/zvxymzwahfafeuyxvpzz|rrrtjowuldcpbjobbpic/.test(testnet) && (!testUrl || !testUrl.includes(mainRef)))
add('Mainnet financial payout, withdrawal and GHC/Paystack rails remain disabled', ['PI_A2U_ENABLED=0','PI_EARNINGS_PAYOUT_REQUESTS_ENABLED=0','PI_EARNINGS_PAYOUT_EXECUTION_ENABLED=0','PI_EARNINGS_AUTO_EXECUTE=false','GHC_WITHDRAWALS_ENABLED=false','GHC_MARKETPLACE_GHC_PAYOUTS_ENABLED=false','PAYSTACK_TRANSFERS_ENABLED=false','PAYSTACK_LIVE_TRANSFERS_APPROVED=false'].every(x=>has(mainnet,x)))
add('Mainnet contains no Testnet-only unlock or A2U selectors', !/^(PI_A2U_TESTNET_ONLY|GHC_TESTNET_UNLOCK|NEXT_PUBLIC_GHC_TESTNET_UNLOCK)=/m.test(mainnet))
add('Testnet A2U is explicitly Testnet-only and unattended execution remains disabled', has(testnet,'PI_A2U_TESTNET_ONLY=true') && has(testnet,'PI_EARNINGS_AUTO_EXECUTE=false'))
add('Testnet workflow targets only the canonical Testnet project and is read-only', testWorkflowRef === testRef && /supabase migration list --remote/.test(testnetWorkflow) && !/supabase\s+(db\s+push|migration\s+repair)/i.test(testnetWorkflow) && !/SUPABASE_DB_PASSWORD_MAINNET/.test(testnetWorkflow))
add('Mainnet workflow is manual, source-only and has no DB credentials or mutation command', /workflow_dispatch:/.test(mainnetWorkflow) && !/supabase\s+(db\s+push|migration\s+repair)/i.test(mainnetWorkflow) && !/SUPABASE_DB_PASSWORD/i.test(mainnetWorkflow))
add('Testnet apply order explicitly excludes Mainnet-only migration', /20261211220000_run684_mainnet_atomic_pi_marketplace\.sql` \| MAINNET_ONLY \| DO_NOT_APPLY_TESTNET/.test(applyOrder))
add('shared release contract requires separate projects, credentials, histories and human Mainnet promotion', parity.nonNegotiable?.separateVercelProjects === true && parity.nonNegotiable?.separateSupabaseProjectsAndMigrationHistory === true && parity.nonNegotiable?.noTestnetSecretsInMainnet === true && parity.nonNegotiable?.noMainnetSecretsInTestnet === true && parity.nonNegotiable?.noAutomaticMainnetPromotion === true && mainnetContract.releasePolicy.includes('promote-only-after-testnet-acceptance-and-explicit-approval'))
add('dual-environment integrity gate is wired into static and prebuild verification', ['verify:static','prebuild:checks'].every(k => scripts[k]?.includes('check-run725-dual-environment-integrity.mjs')))
add('RUN757 Testnet messaging repair is isolated and grants only server-side INSERT', policy.testnetOnlyFiles?.includes(messagingGrantFile) && messagingGrantSql.includes('GRANT INSERT ON TABLE public.gh_messages TO service_role;') && messagingGrantSql.includes('gh_messages RLS is not enabled') && !clientMessageInsertGrant.test(messagingGrantSql))
add('RUN757 client-role grant detector rejects authenticated grants but allows service_role', clientMessageInsertGrant.test('GRANT INSERT ON TABLE public.gh_messages TO authenticated;') && !clientMessageInsertGrant.test('GRANT INSERT ON TABLE public.gh_messages TO service_role;'))
add('old RUN732 messaging migration is held from out-of-order replay', policy.supersededSourceFiles?.some(x => x.sourceFile === '20261213170000_run732_messaging_server_write_acl.sql' && x.disposition === 'SUPERSEDED_DO_NOT_REPLAY') && sourceManifest.includes('20261213170000_run732_messaging_server_write_acl.sql,REVIEW_REQUIRED,') && applyOrder.includes('SUPERSEDED_DO_NOT_REPLAY'))
add('RUN757 appears in the Testnet migration source manifest and review order', sourceManifest.includes(messagingGrantFile + ',REQUIRED,') && applyOrder.includes(messagingGrantFile))
const passed = checks.filter(Boolean).length
console.log(`\nRUN725 dual-environment integrity: ${passed}/${checks.length} passed`)
if (passed !== checks.length) process.exit(1)
