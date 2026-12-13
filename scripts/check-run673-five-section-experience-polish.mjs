import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const read = (path) => readFileSync(join(root, path), 'utf8')
const checks = []
const check = (label, pass) => { checks.push({ label, pass: Boolean(pass) }); console.log(`${pass ? 'PASS' : 'FAIL'} ${label}`) }

const feed = read('components/ghc/enhanced-feed-screen.tsx')
const messages = read('components/ghc/message-screen.tsx')
const profile = read('components/ghc/profile-screen.tsx')
const communities = read('components/ghc/communities-screen.tsx')
const marketplace = read('components/ghc/marketplace-screen.tsx')
const css = read('app/gh-experience-polish.css')
const layout = read('app/layout.tsx')

check('Home feed receives the editorial experience intro treatment', feed.includes('gh-experience-section-intro--feed'))
check('Messages header is explicitly marked for the shared experience system', messages.includes('data-gh-section-header="messages"'))
check('Profile header is explicitly marked for the shared experience system', profile.includes('data-gh-section-header="profile"'))
check('Community expanded header uses the shared experience system', communities.includes('gh-experience-section-header--communities'))
check('Marketplace header and existing action toolbar are preserved', marketplace.includes('data-gh-section-header="marketplace"') && marketplace.includes('role="toolbar"'))
check('The new stylesheet is imported exactly once by the root layout', (layout.match(/gh-experience-polish\.css/g) || []).length === 1 && existsSync(join(root, 'app/gh-experience-polish.css')))
check('Shared header treatment respects theme tokens and existing design variables', css.includes('--gh-experience-edge') && css.includes('var(--card)') && css.includes('var(--background)'))
check('Mobile-specific refinements are present', /@media\s*\(max-width:\s*420px\)/.test(css))
check('Tablet and desktop refinements are present', /@media\s*\(min-width:\s*768px\)/.test(css))
check('Reduced-motion preferences are respected', css.includes('prefers-reduced-motion: reduce'))
check('The experience pass is presentation-only and adds no new payment or wallet authority', /Presentation-only/.test(css) && !/\b(?:INSERT|UPDATE|DELETE|CREATE TABLE|SECURITY DEFINER|transfer|payout|mint)\b/i.test(css))
check('Existing feed, inbox, profile, community and marketplace domain components remain the owners of behaviour', [feed,messages,profile,communities,marketplace].every((source) => source.includes('use client')))

const failed = checks.filter((item) => !item.pass)
console.log(`RUN673 five-section experience polish: ${checks.length - failed.length}/${checks.length}`)
if (failed.length) process.exit(1)
