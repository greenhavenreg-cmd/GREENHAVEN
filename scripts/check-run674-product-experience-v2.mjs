import fs from 'node:fs'
import assert from 'node:assert/strict'

const css = fs.readFileSync(new URL('../app/gh-product-experience-v2.css', import.meta.url), 'utf8')
const layout = fs.readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8')
const rewards = fs.readFileSync(new URL('../components/ghc/rewards-centre-screen.tsx', import.meta.url), 'utf8')
const daily = fs.readFileSync(new URL('../components/ghc/daily-reward-experience.tsx', import.meta.url), 'utf8')
const checks = [
  ['product experience stylesheet is loaded last', layout.indexOf('gh-product-experience-v2.css') > layout.indexOf('gh-success-moment.css')],
  ['all six core user-facing surfaces are styled', ['gh-world-feed','gh-world-profile','gh-world-messages','gh-world-community','gh-world-marketplace','gh-world-rewards'].every((x) => css.includes(x))],
  ['reward balance surface has a stable semantic hook', rewards.includes('data-gh-reward-surface="balance"')],
  ['recommended next action has a stable semantic hook', rewards.includes('data-gh-reward-surface="next-action"')],
  ['challenge cards expose canonical status and recommendation state', rewards.includes('data-gh-challenge-status={status}') && rewards.includes('data-gh-recommended={card.recommended ? "true" : "false"}')],
  ['challenge cards use context-appropriate Lucide icon mapping', rewards.includes('function ChallengeIcon') && ['UserRound','Users','FileText','MessageCircle','UserPlus','ShoppingBag'].every((x) => rewards.includes(x))],
  ['unlocked achievements are semantically identified', rewards.includes('data-gh-achievement="unlocked"')],
  ['achievement icons are mapped to canonical milestone categories', rewards.includes('function AchievementIcon') && ['ShieldCheck','Sprout','GraduationCap','Trophy','BadgeCheck','PenLine','Library'].every((x) => rewards.includes(x))],
  ['achievement rarity and unlock date are visible', rewards.includes('function AchievementRarity') && rewards.includes('Unlocked {formatWhen(a.unlockedAt)}')],
  ['daily claim dialog has a semantic presentation hook', daily.includes('data-gh-reward-surface="daily-claim"')],
  ['reduced motion is respected', /prefers-reduced-motion:\s*reduce/.test(css)],
  ['hover elevation is limited to hover-capable devices', /hover:hover/.test(css)],
  ['focus-visible treatment is present', css.includes(':focus-visible')],
  ['no client-side reward or balance mutation was added', !/set(?:Balance|Wallet|Ghc|RewardAmount)\s*\(/.test(rewards.slice(rewards.indexOf('function ChallengeIcon')))],
]
let failed = 0
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`)
  if (!ok) failed++
}
console.log(`RUN674 product experience v2: ${checks.length - failed}/${checks.length} checks passed`)
if (failed) process.exitCode = 1
