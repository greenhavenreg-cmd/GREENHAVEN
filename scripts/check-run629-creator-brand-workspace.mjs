#!/usr/bin/env node
import { readFileSync } from "node:fs"
const read = (p) => readFileSync(p, "utf8")
const types = read("lib/ghc-types.ts")
const sanitizer = read("lib/profile/professional-identity.ts")
const store = read("lib/server/identity/profile-store.ts")
const ui = read("components/ghc/profile-professional-showcase.tsx")
const checks = [
  ["Business profile schema supports a brand kit", ["tagline", "websiteUrl", "logoUrl", "coverUrl", "brandColor", "primaryCtaLabel", "primaryCtaUrl"].every((key) => types.includes(`${key}?:`))],
  ["Server sanitizer persists bounded brand text and links", sanitizer.includes("boundedIdentityText(raw.tagline, 160)") && sanitizer.includes("safePortfolioHref(raw.websiteUrl)") && sanitizer.includes("safePortfolioHref(raw.logoUrl)") && sanitizer.includes("safePortfolioHref(raw.coverUrl)")],
  ["Brand colors accept only six-digit hex values", sanitizer.includes("/^#[0-9a-f]{6}$/i.test(raw.brandColor)")],
  ["Primary CTA label and URL are bounded and HTTPS validated", sanitizer.includes("boundedIdentityText(raw.primaryCtaLabel, 32)") && sanitizer.includes("safePortfolioHref(raw.primaryCtaUrl)")],
  ["Profile store applies business sanitizer on writes", store.includes("sanitizeBusinessIdentityPayload")],
  ["Brand workspace editor is part of existing business profile editor", ui.includes("Brand workspace") && ui.includes("draft.brandTagline")],
  ["Public brand card renders logo, cover and brand color", ui.includes("Business brand cover") && ui.includes("Business logo") && ui.includes("business?.brandColor")],
  ["Public website and CTA links use safe URL validation", ui.includes("safePortfolioUrl(business.websiteUrl)") && ui.includes("safePortfolioUrl(business.primaryCtaUrl)")],
  ["No new account or duplicate business identity is introduced", !ui.includes("createBusinessAccount") && !ui.includes("newBusinessUser")],
]
let failed = 0
for (const [name, ok] of checks) { console.log(`${ok ? "PASS" : "FAIL"} ${name}`); if (!ok) failed++ }
console.log(`RUN629 Creator brand workspace: ${checks.length - failed}/${checks.length} checks passed`)
if (failed) process.exit(1)
