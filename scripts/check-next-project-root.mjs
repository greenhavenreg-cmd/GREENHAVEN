#!/usr/bin/env node
/** Fail early with an actionable diagnostic when Vercel builds from the wrong root. */
import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"

const root = process.cwd()
const packagePath = resolve(root, "package.json")
if (!existsSync(packagePath)) {
  console.error(`[next-root] No package.json found in ${root}. Set Vercel Root Directory to the GH-CONNECT application root.`)
  process.exit(1)
}
const pkg = JSON.parse(readFileSync(packagePath, "utf8"))
const hasAppRouter = existsSync(resolve(root, "app", "page.tsx")) || existsSync(resolve(root, "app", "page.jsx")) || existsSync(resolve(root, "app", "page.js"))
const hasPagesRouter = existsSync(resolve(root, "pages", "index.tsx")) || existsSync(resolve(root, "pages", "index.jsx")) || existsSync(resolve(root, "pages", "index.js"))
if (!hasAppRouter && !hasPagesRouter) {
  console.error(`[next-root] ${pkg.name || "Project"} ${pkg.version || ""} has no app/page or pages/index entry in ${root}. Vercel is building from the wrong Root Directory or the deployment commit is missing the application tree. Set Root Directory to the repository root (.) and redeploy the intended commit.`)
  process.exit(1)
}
if (!pkg.dependencies?.next && !pkg.devDependencies?.next) {
  console.error(`[next-root] Next.js is not declared in ${packagePath}. Check the configured Vercel Root Directory.`)
  process.exit(1)
}
console.log(`[next-root] Valid Next.js project root: ${root}`)
