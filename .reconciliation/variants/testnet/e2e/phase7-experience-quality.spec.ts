import { test, expect, type Page, type BrowserContext } from "@playwright/test"
import { resolveE2eBaseUrl } from "../lib/e2e/resolve-base-url.mjs"

const PUBLIC_ROUTES = [
  { path: "/terms", heading: "Terms of Service" },
  { path: "/privacy", heading: "Privacy Policy" },
  { path: "/support", heading: "Help & Support" },
] as const
const VIEWPORTS = [
  { width: 320, height: 740, name: "compact-phone" },
  { width: 360, height: 780, name: "phone" },
  { width: 390, height: 844, name: "large-phone" },
  { width: 768, height: 900, name: "tablet-portrait" },
  { width: 1024, height: 900, name: "tablet-landscape" },
  { width: 1440, height: 1000, name: "desktop" },
] as const

async function injectExplicitQaSession(context: BrowserContext) {
  const cookieHeader = process.env.GHC_E2E_COOKIE_A?.trim()
  const resolved = resolveE2eBaseUrl(process.env)
  if (!cookieHeader || !resolved.ok || resolved.isProdTarget || process.env.GHC_E2E_TARGET === "production") return false
  const cookiePart = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith("gh_session="))
  const value = cookiePart ? cookiePart.slice("gh_session=".length) : cookieHeader
  if (!value || /[\r\n;]/.test(value)) throw new Error("GHC_E2E_COOKIE_A must contain one dedicated Preview/Testnet gh_session value")
  await context.addCookies([{ name: "gh_session", value, url: resolved.baseUrl, httpOnly: true, secure: resolved.baseUrl.startsWith("https:"), sameSite: "Lax" }])
  return true
}

async function inspectSemantics(page: Page, label: string) {
  const audit = await page.evaluate(() => {
    const visible = (element: Element) => {
      const node = element as HTMLElement
      const style = getComputedStyle(node)
      const rect = node.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0" && !node.closest('[aria-hidden="true"], [inert]')
    }
    const nameOf = (element: Element) => {
      const node = element as HTMLElement
      const labelledBy = node.getAttribute("aria-labelledby")
      const labelled = labelledBy?.split(/\s+/).map((id) => document.getElementById(id)?.textContent?.trim() || "").join(" ")
      const label = node.getAttribute("aria-label") || labelled || (node as HTMLInputElement).labels?.[0]?.textContent || node.textContent || node.getAttribute("title") || ""
      return label.replace(/\s+/g, " ").trim()
    }
    const duplicates = [...document.querySelectorAll("[id]")].map((node) => node.id).filter((id, index, all) => all.indexOf(id) !== index)
    const unnamedButtons = [...document.querySelectorAll("button,[role=button]")].filter(visible).filter((node) => !nameOf(node)).map((node) => node.outerHTML.slice(0, 180)).slice(0, 12)
    const unnamedLinks = [...document.querySelectorAll("a[href]")].filter(visible).filter((node) => !nameOf(node)).map((node) => node.outerHTML.slice(0, 180)).slice(0, 12)
    const unlabeledFields = [...document.querySelectorAll("input:not([type=hidden]),textarea,select")].filter(visible).filter((node) => {
      const input = node as HTMLInputElement
      return !input.labels?.length && !input.getAttribute("aria-label") && !input.getAttribute("aria-labelledby")
    }).map((node) => node.outerHTML.slice(0, 180)).slice(0, 12)
    const imagesWithoutAlt = [...document.querySelectorAll("img")].filter(visible).filter((node) => !node.hasAttribute("alt")).map((node) => node.outerHTML.slice(0, 180)).slice(0, 12)
    const headings = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].filter(visible).map((node) => ({ level: Number(node.tagName.slice(1)), text: node.textContent?.trim().slice(0, 80) || "" }))
    const brokenInPageLinks = [...document.querySelectorAll('a[href^="#"]')].filter(visible).map((node) => (node as HTMLAnchorElement).hash).filter((hash) => hash.length > 1 && !document.getElementById(decodeURIComponent(hash.slice(1))))
    return { duplicates: [...new Set(duplicates)].slice(0, 12), unnamedButtons, unnamedLinks, unlabeledFields, imagesWithoutAlt, headings, brokenInPageLinks }
  })
  expect(audit.duplicates, `${label}: duplicate IDs`).toEqual([])
  expect(audit.unnamedButtons, `${label}: visible buttons need accessible names`).toEqual([])
  expect(audit.unnamedLinks, `${label}: visible links need accessible names`).toEqual([])
  expect(audit.unlabeledFields, `${label}: visible fields need programmatic labels`).toEqual([])
  expect(audit.imagesWithoutAlt, `${label}: visible images need alt attributes (empty alt is valid for decorative images)`).toEqual([])
  expect(audit.brokenInPageLinks, `${label}: in-page links must target existing IDs`).toEqual([])
  expect(audit.headings.filter((heading) => heading.level === 1).length, `${label}: one visible primary heading`).toBe(1)
  for (let index = 1; index < audit.headings.length; index += 1) {
    expect(audit.headings[index].level, `${label}: heading order near "${audit.headings[index].text}"`).toBeLessThanOrEqual(audit.headings[index - 1].level + 1)
  }
}

async function assertViewportIntegrity(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
    height: document.documentElement.clientHeight,
  }))
  expect(metrics.height, `${label}: viewport has a usable height`).toBeGreaterThan(0)
  expect(metrics.document, `${label}: document horizontal overflow`).toBeLessThanOrEqual(metrics.viewport + 1)
  expect(metrics.body, `${label}: body horizontal overflow`).toBeLessThanOrEqual(metrics.viewport + 1)
}

test.describe("Phase 25 — public experience, responsive and semantic quality", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route.path} renders, navigates and remains usable across six viewport classes`, async ({ page }, testInfo) => {
      test.setTimeout(90_000)
      for (const viewport of VIEWPORTS) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height })
        const response = await page.goto(route.path, { waitUntil: "domcontentloaded" })
        expect(response, `${route.path}: document response at ${viewport.name}`).toBeTruthy()
        expect(response!.status(), `${route.path}: HTTP status at ${viewport.name}`).toBeLessThan(500)
        await expect(page.locator("main")).toBeVisible()
        await expect(page.getByRole("heading", { level: 1, name: route.heading })).toBeVisible()
        await assertViewportIntegrity(page, `${route.path} ${viewport.name}`)
        await inspectSemantics(page, `${route.path} ${viewport.name}`)
        await page.screenshot({ path: testInfo.outputPath(`${route.path.slice(1)}-${viewport.name}.png`), fullPage: false, animations: "disabled" })
      }
    })
  }

  test("portal setup remains protected for unauthenticated visitors", async ({ page }) => {
    await page.goto("/portal-setup", { waitUntil: "domcontentloaded" })
    await expect.poll(() => new URL(page.url()).pathname).toBe("/")
    await expect.poll(() => new URL(page.url()).searchParams.get("auth_required")).toBe("1")
  })

  test("legal and support navigation links resolve to the expected public destinations", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    for (const path of ["/terms", "/privacy", "/support"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" })
      const nav = page.getByRole("navigation", { name: "Legal navigation" })
      await expect(nav.getByRole("link", { name: /GreenHaven/ })).toHaveAttribute("href", "/")
      await expect(nav.getByRole("link", { name: "Privacy", exact: true })).toHaveAttribute("href", "/privacy")
      await expect(nav.getByRole("link", { name: "Terms", exact: true })).toHaveAttribute("href", "/terms")
      await expect(nav.getByRole("link", { name: "Support", exact: true })).toHaveAttribute("href", "/support")
      await expect(page.getByRole("navigation", { name: "Footer legal links" })).toBeVisible()
    }
  })

  test("keyboard traversal keeps focus on-screen and visible across the support experience", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto("/support", { waitUntil: "domcontentloaded" })
    await page.keyboard.press("Tab")
    let visited = 0
    for (let index = 0; index < 16; index += 1) {
      const state = await page.evaluate(() => {
        const node = document.activeElement as HTMLElement | null
        if (!node || node === document.body) return null
        const rect = node.getBoundingClientRect()
        const style = getComputedStyle(node)
        return {
          tag: node.tagName,
          visible: rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none",
          intersectsViewport: rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth,
          focusVisible: node.matches(":focus-visible"),
        }
      })
      if (!state) break
      expect(state.visible, `keyboard stop ${index + 1} must be visible`).toBe(true)
      expect(state.intersectsViewport, `keyboard stop ${index + 1} must remain within the usable viewport`).toBe(true)
      expect(state.focusVisible, `keyboard stop ${index + 1} must expose a visible focus state`).toBe(true)
      visited += 1
      await page.keyboard.press("Tab")
    }
    expect(visited).toBeGreaterThanOrEqual(5)
  })

  test("external support links opened in a new tab use safe opener isolation", async ({ page }) => {
    await page.goto("/support", { waitUntil: "domcontentloaded" })
    const external = page.locator('a[target="_blank"]')
    const count = await external.count()
    expect(count).toBeGreaterThan(0)
    for (let index = 0; index < count; index += 1) {
      const link = external.nth(index)
      await expect(link).toHaveAttribute("rel", /noopener/)
      await expect(link).toHaveAttribute("href", /^https:\/\//)
    }
  })

  test("support FAQ disclosure controls work with pointer and keyboard", async ({ page }) => {
    await page.goto("/support", { waitUntil: "domcontentloaded" })
    const disclosure = page.locator("details").first()
    await expect(disclosure).toBeVisible()
    const summary = disclosure.locator("summary")
    await summary.click()
    await expect(disclosure).toHaveAttribute("open", "")
    await summary.focus()
    await page.keyboard.press("Enter")
    await expect(disclosure).not.toHaveAttribute("open", "")
    await summary.focus()
    await page.keyboard.press("Space")
    await expect(disclosure).toHaveAttribute("open", "")
  })

  test("public pages respect reduced-motion and color-scheme media preferences", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" })
    await page.goto("/terms", { waitUntil: "domcontentloaded" })
    const dark = await page.evaluate(() => ({
      reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
      darkScheme: matchMedia("(prefers-color-scheme: dark)").matches,
      language: document.documentElement.lang,
    }))
    expect(dark.reducedMotion).toBe(true)
    expect(dark.darkScheme).toBe(true)
    expect(dark.language).not.toBe("")
    await page.emulateMedia({ reducedMotion: "no-preference", colorScheme: "light" })
    const light = await page.evaluate(() => ({
      reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
      darkScheme: matchMedia("(prefers-color-scheme: dark)").matches,
    }))
    expect(light.reducedMotion).toBe(false)
    expect(light.darkScheme).toBe(false)
  })

  test("long legal documents support real anchor navigation and readable scroll position", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/terms", { waitUntil: "domcontentloaded" })
    const toc = page.getByRole("navigation", { name: "On this page" })
    const firstSection = toc.locator("a[href^='#']").first()
    await expect(firstSection).toBeVisible()
    const href = await firstSection.getAttribute("href")
    expect(href).toMatch(/^#[A-Za-z0-9_-]+$/)
    await firstSection.click()
    const target = page.locator(href!)
    await expect(target).toBeVisible()
    await expect.poll(() => target.evaluate((node) => node.getBoundingClientRect().top), { timeout: 5_000 }).toBeGreaterThanOrEqual(-1)
    await expect.poll(() => target.evaluate((node) => node.getBoundingClientRect().top), { timeout: 5_000 }).toBeLessThan(160)
  })
})

test.describe("Phase 25 — authenticated theme and interaction acceptance", () => {
  test("system theme responds to OS changes and keeps the chosen theme mode explicit", async ({ page, context }) => {
    const seeded = await injectExplicitQaSession(context)
    if (!seeded) test.skip(true, "requires a dedicated authenticated Preview/Testnet QA session")
    await page.emulateMedia({ colorScheme: "light" })
    await page.goto("/", { waitUntil: "domcontentloaded" })
    const navigation = page.getByRole("navigation", { name: "Main navigation" })
    if (!(await navigation.isVisible().catch(() => false))) test.skip(true, "provided QA session did not establish an authenticated app shell")
    const root = page.locator("html")
    const mode = await root.getAttribute("data-theme-mode")
    if (mode !== "system") test.skip(true, `QA account theme mode is ${mode ?? "not yet hydrated"}; use a dedicated account configured to System`)
    await expect(root).not.toHaveClass(/\bdark\b/)
    await page.emulateMedia({ colorScheme: "dark" })
    await expect(root).toHaveClass(/\bdark\b/)
    await expect(root).toHaveAttribute("data-theme-mode", "system")
    await page.emulateMedia({ colorScheme: "light" })
    await expect(root).not.toHaveClass(/\bdark\b/)
  })

  test("notification modal traps focus, locks background scroll, handles Escape and restores its opener", async ({ page, context }) => {
    const seeded = await injectExplicitQaSession(context)
    if (!seeded) test.skip(true, "requires a dedicated authenticated Preview/Testnet QA session")
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/", { waitUntil: "domcontentloaded" })
    const navigation = page.getByRole("navigation", { name: "Main navigation" })
    if (!(await navigation.isVisible().catch(() => false))) test.skip(true, "provided QA session did not establish an authenticated app shell")

    const opener = page.getByRole("button", { name: /notifications/i }).first()
    await expect(opener).toHaveAttribute("aria-haspopup", "dialog")
    const originalOverflow = await page.evaluate(() => document.body.style.overflow)
    await opener.click()
    const dialog = page.getByRole("dialog", { name: /notifications/i })
    await expect(dialog).toBeVisible()
    const initialFocus = dialog.locator('[data-dialog-initial-focus="true"]')
    await expect(initialFocus).toBeFocused({ timeout: 3_000 })
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden")

    await page.keyboard.press("Tab")
    await expect.poll(() => dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true)
    await page.keyboard.press("Shift+Tab")
    await expect.poll(() => dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true)
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()
    expect(await page.evaluate(() => document.body.style.overflow)).toBe(originalOverflow)
  })

  test("authenticated screen keeps focus visible and dialog semantics coherent when dialogs are presented", async ({ page, context }) => {
    const seeded = await injectExplicitQaSession(context)
    if (!seeded) test.skip(true, "requires a dedicated authenticated Preview/Testnet QA session")
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/", { waitUntil: "domcontentloaded" })
    const navigation = page.getByRole("navigation", { name: "Main navigation" })
    if (!(await navigation.isVisible().catch(() => false))) test.skip(true, "provided QA session did not establish an authenticated app shell")
    await inspectSemantics(page, "authenticated home shell")

    const focusReport = await page.evaluate(() => {
      const candidates = [...document.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex="0"]')]
      const visible = candidates.filter((node) => {
        const rect = node.getBoundingClientRect()
        const style = getComputedStyle(node)
        return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none" && !node.closest('[aria-hidden="true"],[inert]')
      })
      return { visibleCount: visible.length, mainCount: document.querySelectorAll("main").length }
    })
    expect(focusReport.visibleCount).toBeGreaterThan(0)
    expect(focusReport.mainCount).toBeGreaterThan(0)

    const dialogs = page.locator('[role="dialog"][aria-modal="true"]')
    const count = await dialogs.count()
    for (let index = 0; index < count; index += 1) {
      const dialog = dialogs.nth(index)
      if (!(await dialog.isVisible().catch(() => false))) continue
      const semantics = await dialog.evaluate((node) => ({
        name: node.getAttribute("aria-label") || (node.getAttribute("aria-labelledby") ? document.getElementById(node.getAttribute("aria-labelledby")!)?.textContent?.trim() : ""),
        focusable: node.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex="0"]').length,
      }))
      expect(semantics.name, "modal dialogs need an accessible name").toBeTruthy()
      expect(semantics.focusable, "modal dialogs need at least one operable control").toBeGreaterThan(0)
    }
  })
})
