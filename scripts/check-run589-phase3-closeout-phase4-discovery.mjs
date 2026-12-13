#!/usr/bin/env node
/** RUN589 — Phase 3 account isolation closeout + Phase 4 financial discovery gate. */
import { readFileSync, readdirSync, existsSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const wallet = read('contexts/domains/wallet-read-provider.tsx')
const sessions = read('lib/server/identity/session-store.ts')
const sessionRoute = read('app/api/auth/session/route.ts')
const logoutRoute = read('app/api/auth/logout/route.ts')
const onboarding = read('contexts/ghc-context.tsx')
const onboardingUi = read('components/ghc/onboarding.tsx')
const profile = read('components/ghc/profile-screen.tsx')
const settings = read('components/ghc/settings.tsx')
const economy = read('lib/domains/economy-ledger.ts')
const walletV2 = read('lib/domains/wallet-v2.ts')
const walletScreen = read('features/wallet/wallet-screen.tsx')
const routes = readdirSync('app/api/economy', { recursive: true }).filter((x) => String(x).endsWith('route.ts'))
const packageJson = JSON.parse(read('package.json'))
const checks = [
  ['wallet cache subscribes to canonical identity changes', wallet.includes('IdentityService.subscribe')],
  ['wallet account switch aborts prior request and advances sequence', /requestSequence\.current \+= 1[\s\S]{0,180}activeRequest\.current\?\.abort\(\)/.test(wallet)],
  ['wallet state is cleared before the next account snapshot', /setSnapshot\(\{ status: "loading", availableGhc: null/.test(wallet)],
  ['wallet response is bound to the request identity', /requestUserId !== IdentityService\.getCurrentUserId\(\)/.test(wallet)],
  ['wallet rejects a server snapshot for a different canonical user', wallet.includes('isWalletSnapshotForIdentity(wallet, requestUserId)') && walletV2.includes('actual === expected')],
  ['session validation checks revocation and both expiry limits', /if \(rec\.revokedAt != null\) return true[\s\S]*?absoluteExpiresAt[\s\S]*?expiresAt/.test(sessions)],
  ['session validation slides idle expiry without exceeding absolute expiry', /Math\.min\(t \+ SESSION_IDLE_TTL_MS, rec\.absoluteExpiresAt\)/.test(sessions)],
  ['session endpoint validates cookie against durable session authority', sessionRoute.includes('validateSession(token, { touch: true })')],
  ['logout revokes session and clears session cookie', logoutRoute.includes('revokeSessionByToken') && logoutRoute.includes('buildClearSessionCookieHeader')],
  ['onboarding completion requires server-confirmed identity flag', /body\?\.identity\?\.onboardingCompleted === true/.test(onboarding)],
  ['onboarding UI retains retryable failure and durable media upload path', onboardingUi.includes('uploadDurableMedia') && onboardingUi.includes('completeOnboarding')],
  ['profile media uses durable upload and server-backed profile journeys', profile.includes('uploadDurableMedia') && profile.includes('timelineRetry')],
  ['settings consolidates privacy and active-session controls', settings.includes('ActiveSessionsPanel') && settings.includes('section === "privacy"')],
  ['wallet snapshot schema requires canonical user id', walletV2.includes('WALLET_INVALID_USER_ID')],
  ['wallet provider rejects unreconciled ledger snapshots before display', wallet.includes('isWalletSnapshotReconciled(wallet)') && walletV2.includes('availablePlusLockedEqualsLedger === true')],
  ['wallet read provider does not reference an undeclared local membership object', !/membershipTier:\s*local\.membershipTier/.test(wallet)],
  ['wallet display never falls back to local cached balances', /const balance = authoritativeWallet\.availableGhc \?\? 0/.test(walletScreen) && !/availableGhc \?\? wallet\?\.balance/.test(walletScreen)],
  ['wallet pending and locked values remain server-authoritative', /const pending = authoritativeWallet\.pendingGhc \?\? 0/.test(walletScreen) && /const locked = authoritativeWallet\.lockedGhc \?\? 0/.test(walletScreen)],
  ['zero-balance empty state only appears after server confirmation', /const lowBalance = walletConfirmed && balance === 0 && displayPending === 0/.test(walletScreen)],
  ['ledger computation isolates transactions by user id', economy.includes('if (tx.userId !== userId) continue')],
  ['Phase 4 API inventory includes wallet, transfers, rewards and withdrawals', ['wallet/summary/route.ts','transfers/route.ts','rewards/claim/route.ts','withdrawals/route.ts'].every((p) => routes.includes(p))],
  ['session rotation concurrency runtime regression remains registered', packageJson.scripts['verify:static'].includes('test-run440-session-rotation.mjs')],
]
let failed = 0
for (const [label, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failed++ }
console.log(`\nRUN589 Phase 3 closeout + Phase 4 discovery: ${checks.length - failed}/${checks.length}`)
if (failed) process.exit(1)
